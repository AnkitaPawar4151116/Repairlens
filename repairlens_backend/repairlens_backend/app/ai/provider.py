"""AI provider abstraction. Add another provider by subclassing AIProvider and
registering it in get_provider(); nothing else in the app needs to change."""
import asyncio
import base64
import json
import re
from abc import ABC, abstractmethod

from app.core import config
from app.core.errors import AIError
from app.services.http import http

Image = tuple[bytes, str]  # (bytes, mime type)


class AIProvider(ABC):
    @abstractmethod
    async def generate_json(
        self, system: str, prompt: str, files: list[Image] | None = None, temperature: float = 0.3
    ) -> dict: ...


def _parse_json(text: str) -> dict:
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text)
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start == -1 or end == -1:
            raise AIError("The AI returned text that was not valid JSON.")
        try:
            data = json.loads(text[start : end + 1])
        except json.JSONDecodeError:
            raise AIError("The AI returned text that was not valid JSON.")
    if not isinstance(data, dict):
        raise AIError("The AI returned an unexpected format.")
    return data



class GeminiProvider(AIProvider):
    async def generate_json(
        self, system, prompt, files=None, temperature=0.3
    ) -> dict:

        if not config.GEMINI_API_KEY:
            raise AIError(
                "The AI service is not configured on the server (missing GEMINI_API_KEY)."
            )

        parts: list[dict] = [{"text": prompt}]

        for data, mime in files or []:
            parts.append({
                "inline_data": {
                    "mime_type": mime,
                    "data": base64.b64encode(data).decode()
                }
            })

        body = {
            "systemInstruction": {
                "parts": [{"text": system}]
            },
            "contents": [
                {
                    "role": "user",
                    "parts": parts
                }
            ],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": temperature
            },
        }

        url = (
            f"https://generativelanguage.googleapis.com/v1beta/"
            f"models/{config.GEMINI_MODEL}:generateContent"
        )

        headers = {
            "x-goog-api-key": config.GEMINI_API_KEY,
            "Content-Type": "application/json"
        }

        last_status = 0

        # Maximum 3 attempts (1 original + 2 retries)
        for attempt in range(3):
            try:
                r = await http.post(
                    url,
                    headers=headers,
                    json=body
                )

            except Exception as e:
                print("GEMINI CONNECTION ERROR:", str(e))

                if attempt < 2:
                    await asyncio.sleep(2 ** (attempt + 1))
                    continue

                raise AIError(
                    "Could not reach the AI service. Please try again."
                )

            last_status = r.status_code

            # Retry temporary server errors
            if last_status in (429, 500, 502, 503) and attempt < 2:
                wait_time = 2 ** (attempt + 1)
                print(
                    f"Gemini returned {last_status}. "
                    f"Retrying in {wait_time} seconds..."
                )
                await asyncio.sleep(wait_time)
                continue

            break

        # Handle API errors only when status is NOT 200
        if last_status != 200:

            try:
                error_details = r.json()
            except Exception:
                error_details = r.text[:2000]

            print("GEMINI API ERROR STATUS:", last_status)
            print("GEMINI API ERROR DETAILS:", error_details)

            if last_status in (400, 403):
                raise AIError(
                    "The AI service rejected the request. Check backend terminal logs."
                )

            if last_status == 429:
                raise AIError(
                    "The AI service is busy right now. Please try again in a minute."
                )

            raise AIError(
                f"The AI service returned an error ({last_status})."
            )

        # Process successful Gemini response
        try:
            response_data = r.json()
            candidate = response_data["candidates"][0]

            response_text = "".join(
                p.get("text", "")
                for p in candidate["content"]["parts"]
            )

        except Exception:
            raise AIError(
                "The AI returned no usable answer (it may have been blocked)."
            )

        return _parse_json(response_text)



def get_provider() -> AIProvider:
    if config.AI_PROVIDER == "gemini":
        return GeminiProvider()
    raise AIError(f"Unknown AI provider: {config.AI_PROVIDER}")
