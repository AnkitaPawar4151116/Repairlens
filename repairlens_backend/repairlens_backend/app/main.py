import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import assistant, devices, diagnosis, finance, records
from app.core import config
from app.core.errors import AIError
from app.services.http import http

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await http.aclose()


app = FastAPI(title="RepairLens API", version="1.0.0", lifespan=lifespan)

if config.FRONTEND_ORIGIN:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[config.FRONTEND_ORIGIN, "http://localhost:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )
else:
    app.add_middleware(
        CORSMiddleware,
        allow_origin_regex=r"https://[a-z0-9-]+\.embarko\.app|http://localhost:\d+",
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.exception_handler(AIError)
async def ai_error_handler(_: Request, exc: AIError):
    return JSONResponse(status_code=502, content={"detail": str(exc)})


@app.get("/health")
async def health():
    return {"status": "ok", "ai_configured": bool(config.GEMINI_API_KEY)}


for module in (devices, diagnosis, finance, records, assistant):
    app.include_router(module.router)
