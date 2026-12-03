"""Configuration. Secrets come from environment variables only.

The Supabase URL and publishable key are PUBLIC values (they are also in the frontend),
so they are safe as defaults. GEMINI_API_KEY is a secret and has no default.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

def _key_from_file() -> str:
    """Fallback for hosts without an env-var screen: read the key from ai_key.txt (top-level folder)."""
    path = Path(__file__).resolve().parents[2] / "ai_key.txt"
    try:
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "PASTE" not in line.upper():
                return line
    except OSError:
        pass
    return ""


def _env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()


SUPABASE_URL = _env("SUPABASE_URL", "https://nskawcpxytldguzwdycv.supabase.co").rstrip("/")
SUPABASE_PUBLISHABLE_KEY = _env(
    "SUPABASE_PUBLISHABLE_KEY", "sb_publishable_tHBP23jeHcDfdOe5SHBhdw_weROkW44"
)
STORAGE_BUCKET = _env("STORAGE_BUCKET", "repairlens")

AI_PROVIDER = _env("AI_PROVIDER", "gemini")
GEMINI_API_KEY = _env("GEMINI_API_KEY") or _key_from_file()
GEMINI_MODEL = _env("GEMINI_MODEL", "gemini-2.5-flash")

# Exact frontend origin, e.g. https://repairlens-web.embarko.app. When empty, any
# *.embarko.app origin and localhost are allowed (set this once the frontend is live).
FRONTEND_ORIGIN = _env("FRONTEND_ORIGIN").rstrip("/")

MAX_IMAGES = 3
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_DOC_BYTES = 8 * 1024 * 1024
IMAGE_MIME = {"image/jpeg", "image/png", "image/webp"}
DOC_MIME = IMAGE_MIME | {"application/pdf"}
DIAGNOSIS_STALE_SECONDS = 5 * 60
