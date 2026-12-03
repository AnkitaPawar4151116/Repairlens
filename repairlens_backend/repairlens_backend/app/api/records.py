from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response

from app.core.auth import CurrentUser, current_user
from app.schemas.models import RepairHistoryIn, ReminderIn, ReminderUpdate
from app.services.supabase import Supabase

router = APIRouter(prefix="/api", tags=["records"])


# ---- Repair history ----
@router.post("/repair-history", status_code=201)
async def add_repair(body: RepairHistoryIn, user: CurrentUser = Depends(current_user)):
    sb = Supabase(user.token)
    if not await sb.get_one("devices", body.device_id):
        raise HTTPException(status_code=404, detail="Device not found.")
    row = body.model_dump(mode="json", exclude_none=True)
    row["user_id"] = user.id
    return await sb.insert("repair_history", row)


@router.get("/repair-history")
async def list_repairs(device_id: UUID | None = None, user: CurrentUser = Depends(current_user)):
    return await Supabase(user.token).select(
        "repair_history", {"device_id": device_id}, order="repair_date.desc.nullslast", limit=200
    )


# ---- Maintenance reminders ----
@router.post("/reminders", status_code=201)
async def add_reminder(body: ReminderIn, user: CurrentUser = Depends(current_user)):
    sb = Supabase(user.token)
    if body.device_id and not await sb.get_one("devices", body.device_id):
        raise HTTPException(status_code=404, detail="Device not found.")
    row = body.model_dump(mode="json", exclude_none=True)
    row["user_id"] = user.id
    return await sb.insert("reminders", row)


@router.get("/reminders")
async def list_reminders(device_id: UUID | None = None, user: CurrentUser = Depends(current_user)):
    return await Supabase(user.token).select(
        "reminders", {"device_id": device_id}, order="due_date.asc", limit=200
    )


@router.put("/reminders/{reminder_id}")
async def update_reminder(reminder_id: UUID, body: ReminderUpdate, user: CurrentUser = Depends(current_user)):
    values = body.model_dump(mode="json", exclude_none=True)
    if not values:
        raise HTTPException(status_code=422, detail="Nothing to update.")
    row = await Supabase(user.token).update("reminders", reminder_id, values)
    if not row:
        raise HTTPException(status_code=404, detail="Reminder not found.")
    return row


@router.delete("/reminders/{reminder_id}", status_code=204)
async def delete_reminder(reminder_id: UUID, user: CurrentUser = Depends(current_user)):
    if not await Supabase(user.token).delete("reminders", reminder_id):
        raise HTTPException(status_code=404, detail="Reminder not found.")
    return Response(status_code=204)
