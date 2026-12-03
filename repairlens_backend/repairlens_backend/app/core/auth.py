"""Verifies the Supabase access token on every protected route.

The user id always comes from Supabase's answer about the token, never from the client.
"""
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.core import config
from app.services.http import http

bearer = HTTPBearer(auto_error=False)


class CurrentUser(BaseModel):
    id: str
    email: str | None = None
    token: str


async def current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> CurrentUser:
    if creds is None or not creds.credentials:
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    try:
        r = await http.get(
            f"{config.SUPABASE_URL}/auth/v1/user",
            headers={
                "apikey": config.SUPABASE_PUBLISHABLE_KEY,
                "Authorization": f"Bearer {creds.credentials}",
            },
        )
    except Exception:
        raise HTTPException(status_code=503, detail="Could not reach the sign-in service.")
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    data = r.json()
    return CurrentUser(id=data["id"], email=data.get("email"), token=creds.credentials)
