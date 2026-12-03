import io

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError


async def read_limited(f: UploadFile, max_bytes: int, allowed_mime: set[str]) -> tuple[bytes, str]:
    """Read an upload with a hard size cap and a MIME allow-list."""
    mime = (f.content_type or "").lower()
    if mime not in allowed_mime:
        raise HTTPException(status_code=415, detail=f"'{f.filename}' is not a supported file type.")
    data = await f.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise HTTPException(status_code=413, detail=f"'{f.filename}' is larger than {max_bytes // (1024 * 1024)} MB.")
    if not data:
        raise HTTPException(status_code=400, detail=f"'{f.filename}' is empty.")
    return data, mime


def normalise_image(data: bytes, max_side: int = 1280) -> bytes:
    """Verify the bytes really are an image, fix rotation, shrink and re-encode as JPEG.

    Shrinking keeps memory low (Embarko apps have 256 MB) and the AI request small.
    """
    try:
        img = Image.open(io.BytesIO(data))
        img.verify()
        img = Image.open(io.BytesIO(data))
        img = ImageOps.exif_transpose(img).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="One of the images could not be read. Try another photo.")
    img.thumbnail((max_side, max_side))
    out = io.BytesIO()
    img.save(out, format="JPEG", quality=85)
    return out.getvalue()
