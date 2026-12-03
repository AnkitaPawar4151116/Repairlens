from datetime import datetime, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile

from app.core import config
from app.core.auth import CurrentUser, current_user
from app.services.diagnosis_service import run_diagnosis
from app.services.supabase import Supabase
from app.utils.files import normalise_image, read_limited

router = APIRouter(prefix="/api", tags=["diagnosis"])

LIST_COLUMNS = "id,device_id,symptoms,status,error,ai_result,created_at"


@router.post("/diagnose", status_code=202)
async def diagnose(
    background: BackgroundTasks,
    symptoms: str = Form(..., min_length=5, max_length=2000),
    category: str = Form("", max_length=60),
    device_name: str = Form("", max_length=120),
    brand: str = Form("", max_length=80),
    model: str = Form("", max_length=80),
    error_code: str = Form("", max_length=80),
    age_years: float | None = Form(None, ge=0, le=60),
    device_id: UUID | None = Form(None),
    images: list[UploadFile] = File(default=[]),
    user: CurrentUser = Depends(current_user),
):
    sb = Supabase(user.token)

    # If an existing device is chosen, its details come from the database (RLS-checked).
    if device_id:
        device = await sb.get_one("devices", device_id)
        if not device:
            raise HTTPException(status_code=404, detail="Device not found.")
        category = category or device.get("category") or ""
        device_name = device_name or device.get("device_name") or ""
        brand = brand or device.get("brand") or ""
        model = model or device.get("model") or ""
    if not device_name.strip():
        raise HTTPException(status_code=422, detail="Please choose or name the device.")

    images = [i for i in images if i.filename]
    if len(images) > config.MAX_IMAGES:
        raise HTTPException(status_code=422, detail=f"You can attach up to {config.MAX_IMAGES} photos.")
    processed: list[bytes] = []
    for f in images:
        data, _ = await read_limited(f, config.MAX_IMAGE_BYTES, config.IMAGE_MIME)
        processed.append(normalise_image(data))

    diag_id = uuid4()
    paths: list[str] = []
    for i, jpeg in enumerate(processed):
        path = f"{user.id}/diagnoses/{diag_id}/{i}.jpg"
        await sb.upload(path, jpeg, "image/jpeg")
        paths.append(path)

    row = {
        "id": str(diag_id),
        "user_id": user.id,
        "device_id": str(device_id) if device_id else None,
        "symptoms": symptoms.strip(),
        "image_path": paths[0] if paths else None,
        "image_paths": paths,
        "status": "pending",
        "request_context": {
            "category": category, "device_name": device_name, "brand": brand, "model": model,
            "error_code": error_code, "age_years": age_years,
        },
    }
    await sb.insert("diagnoses", row)

    ctx = {
        "category": category, "device_name": device_name, "brand": brand, "model": model,
        "error_code": error_code, "age_years": age_years, "symptoms": symptoms.strip(),
        "image_count": len(processed),
    }
    background.add_task(
        run_diagnosis, user.token, str(diag_id), ctx, [(b, "image/jpeg") for b in processed]
    )
    return {"id": str(diag_id), "status": "pending"}


@router.get("/diagnoses")
async def list_diagnoses(device_id: UUID | None = None, user: CurrentUser = Depends(current_user)):
    return await Supabase(user.token).select(
        "diagnoses", {"device_id": device_id}, columns=LIST_COLUMNS, limit=100
    )


async def _load(sb: Supabase, diagnosis_id: UUID) -> dict:
    row = await sb.get_one("diagnoses", diagnosis_id)
    if not row:
        raise HTTPException(status_code=404, detail="Diagnosis not found.")
    return row


def _expire_if_stale(row: dict) -> dict | None:
    """A restart can lose a background job. Treat very old unfinished jobs as failed."""
    if row["status"] not in ("pending", "processing"):
        return None
    created = datetime.fromisoformat(row["created_at"].replace("Z", "+00:00"))
    if (datetime.now(timezone.utc) - created).total_seconds() > config.DIAGNOSIS_STALE_SECONDS:
        return {"status": "failed", "error": "This diagnosis took too long and was stopped. Please try again."}
    return None


@router.get("/diagnoses/{diagnosis_id}")
async def get_diagnosis(diagnosis_id: UUID, user: CurrentUser = Depends(current_user)):
    sb = Supabase(user.token)
    row = await _load(sb, diagnosis_id)
    stale = _expire_if_stale(row)
    if stale:
        row = await sb.update("diagnoses", diagnosis_id, stale) or {**row, **stale}
    urls = []
    for p in row.get("image_paths") or []:
        u = await sb.signed_url(p)
        if u:
            urls.append(u)
    row["image_urls"] = urls
    return row


@router.get("/diagnoses/{diagnosis_id}/status")
async def diagnosis_status(diagnosis_id: UUID, user: CurrentUser = Depends(current_user)):
    sb = Supabase(user.token)
    row = await _load(sb, diagnosis_id)
    stale = _expire_if_stale(row)
    if stale:
        await sb.update("diagnoses", diagnosis_id, stale)
        row = {**row, **stale}
    return {"id": row["id"], "status": row["status"], "error": row.get("error")}
