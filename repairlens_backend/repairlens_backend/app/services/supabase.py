"""Thin Supabase client that acts AS THE SIGNED-IN USER.

Every request carries the user's own access token, so Postgres Row Level Security
decides what is visible. No service/secret key is needed or used by this backend.
"""
from typing import Any

from fastapi import HTTPException

from app.core import config
from app.services.http import http


def _fail(r) -> None:
    if r.status_code < 400:
        return
    if r.status_code == 401:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    if r.status_code in (403, 404):
        raise HTTPException(status_code=404, detail="Not found.")
    detail = "Database request failed."
    try:
        body = r.json()
        detail = body.get("message") or body.get("error") or detail
    except Exception:
        pass
    raise HTTPException(status_code=400 if r.status_code < 500 else 502, detail=str(detail)[:300])


class Supabase:
    def __init__(self, token: str):
        self.headers = {
            "apikey": config.SUPABASE_PUBLISHABLE_KEY,
            "Authorization": f"Bearer {token}",
        }

    def _rest(self, table: str) -> str:
        return f"{config.SUPABASE_URL}/rest/v1/{table}"

    async def select(
        self,
        table: str,
        filters: dict[str, Any] | None = None,
        columns: str = "*",
        order: str | None = "created_at.desc",
        limit: int | None = None,
    ) -> list[dict]:
        params: dict[str, str] = {"select": columns}
        for key, value in (filters or {}).items():
            if value is not None:
                params[key] = f"eq.{value}"
        if order:
            params["order"] = order
        if limit:
            params["limit"] = str(limit)
        r = await http.get(self._rest(table), headers=self.headers, params=params)
        _fail(r)
        return r.json()

    async def get_one(self, table: str, row_id: Any) -> dict | None:
        rows = await self.select(table, {"id": row_id}, order=None, limit=1)
        return rows[0] if rows else None

    async def insert(self, table: str, row: dict) -> dict:
        r = await http.post(
            self._rest(table),
            headers={**self.headers, "Prefer": "return=representation"},
            json=row,
        )
        _fail(r)
        return r.json()[0]

    async def update(self, table: str, row_id: Any, values: dict) -> dict | None:
        r = await http.patch(
            self._rest(table),
            headers={**self.headers, "Prefer": "return=representation"},
            params={"id": f"eq.{row_id}"},
            json=values,
        )
        _fail(r)
        rows = r.json()
        return rows[0] if rows else None

    async def delete(self, table: str, row_id: Any) -> bool:
        r = await http.delete(
            self._rest(table),
            headers={**self.headers, "Prefer": "return=representation"},
            params={"id": f"eq.{row_id}"},
        )
        _fail(r)
        return bool(r.json())

    # ---- Storage (private bucket, path must start with the user's id) ----
    async def upload(self, path: str, data: bytes, mime: str) -> None:
        r = await http.post(
            f"{config.SUPABASE_URL}/storage/v1/object/{config.STORAGE_BUCKET}/{path}",
            headers={**self.headers, "Content-Type": mime, "x-upsert": "true"},
            content=data,
        )
        _fail(r)

    async def signed_url(self, path: str, expires: int = 3600) -> str | None:
        try:
            r = await http.post(
                f"{config.SUPABASE_URL}/storage/v1/object/sign/{config.STORAGE_BUCKET}/{path}",
                headers=self.headers,
                json={"expiresIn": expires},
            )
            if r.status_code != 200:
                return None
            return f"{config.SUPABASE_URL}/storage/v1{r.json()['signedURL']}"
        except Exception:
            return None
