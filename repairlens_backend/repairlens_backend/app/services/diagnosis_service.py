import logging

from pydantic import ValidationError

from app.ai.prompts import DIAGNOSIS_SYSTEM, diagnosis_prompt
from app.ai.provider import Image, get_provider
from app.core.errors import AIError
from app.schemas.models import DiagnosisResult
from app.services.supabase import Supabase

log = logging.getLogger("repairlens.diagnosis")


async def run_diagnosis(token: str, diagnosis_id: str, ctx: dict, images: list[Image]) -> None:
    """Background job: pending -> processing -> completed | failed. Never raises."""
    sb = Supabase(token)
    try:
        await sb.update("diagnoses", diagnosis_id, {"status": "processing"})
        provider = get_provider()

        result: DiagnosisResult | None = None
        last_problem: str | None = None
        for _ in range(2):  # one retry if the model returns a malformed shape
            raw = await provider.generate_json(
                DIAGNOSIS_SYSTEM, diagnosis_prompt(ctx, last_problem), images, temperature=0.3
            )
            try:
                result = DiagnosisResult.model_validate(raw)
                break
            except ValidationError as e:
                last_problem = str(e)[:400]
        if result is None:
            raise AIError("The AI answer could not be understood. Please try again.")

        await sb.update(
            "diagnoses", diagnosis_id, {"status": "completed", "ai_result": result.model_dump(), "error": None}
        )
    except AIError as e:
        await _fail(sb, diagnosis_id, str(e))
    except Exception:
        log.exception("diagnosis %s failed", diagnosis_id)
        await _fail(sb, diagnosis_id, "Something went wrong while analysing. Please try again.")


async def _fail(sb: Supabase, diagnosis_id: str, message: str) -> None:
    try:
        await sb.update("diagnoses", diagnosis_id, {"status": "failed", "error": message})
    except Exception:
        log.exception("could not mark diagnosis %s as failed", diagnosis_id)
