from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response

from app.core.auth import CurrentUser, current_user
from app.core.categories import CATEGORIES
from app.schemas.models import DeviceIn
from app.services.supabase import Supabase

router = APIRouter(prefix="/api", tags=["devices"])


@router.get("/categories")
async def categories():
    return {"categories": CATEGORIES}


@router.post("/devices", status_code=201)
async def create_device(body: DeviceIn, user: CurrentUser = Depends(current_user)):
    row = body.model_dump(mode="json", exclude_none=True)
    row["user_id"] = user.id  # always taken from the verified token
    return await Supabase(user.token).insert("devices", row)


@router.get("/devices")
async def list_devices(user: CurrentUser = Depends(current_user)):
    return await Supabase(user.token).select("devices", limit=200)


@router.get("/devices/{device_id}")
async def get_device(device_id: UUID, user: CurrentUser = Depends(current_user)):
    row = await Supabase(user.token).get_one("devices", device_id)
    if not row:
        raise HTTPException(status_code=404, detail="Device not found.")
    return row


@router.put("/devices/{device_id}")
async def update_device(device_id: UUID, body: DeviceIn, user: CurrentUser = Depends(current_user)):
    row = await Supabase(user.token).update("devices", device_id, body.model_dump(mode="json"))
    if not row:
        raise HTTPException(status_code=404, detail="Device not found.")
    return row


@router.delete("/devices/{device_id}", status_code=204)
async def delete_device(device_id: UUID, user: CurrentUser = Depends(current_user)):
    if not await Supabase(user.token).delete("devices", device_id):
        raise HTTPException(status_code=404, detail="Device not found.")
    return Response(status_code=204)
