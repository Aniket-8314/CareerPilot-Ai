import json
import logging
from typing import Any, Optional

from app.config import settings

logger = logging.getLogger(__name__)


def active_llm_provider() -> str:
    """Return the configured and available LLM provider ('gemini', 'openai', or 'local')."""
    provider = (settings.LLM_PROVIDER or "local").lower().strip()
    if provider == "gemini" and settings.GEMINI_API_KEY:
        return "gemini"
    if provider == "openai" and settings.OPENAI_API_KEY:
        return "openai"
    if settings.GEMINI_API_KEY:
        return "gemini"
    if settings.OPENAI_API_KEY:
        return "openai"
    return "local"


def generate_structured_json(prompt: str, system_instruction: str = "") -> Optional[dict[str, Any]]:
    """Call Gemini or OpenAI to return a JSON object; returns None if in local mode or on failure."""
    provider = active_llm_provider()
    if provider == "local":
        return None

    if provider == "gemini":
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction or None,
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            return json.loads(response.text)
        except Exception as exc:
            logger.warning("Gemini JSON generation failed: %s", exc)
            return None

    if provider == "openai":
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
            resp = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=messages,
                response_format={"type": "json_object"},
                temperature=0.1,
            )
            content = resp.choices[0].message.content or "{}"
            return json.loads(content)
        except Exception as exc:
            logger.warning("OpenAI JSON generation failed: %s", exc)
            return None

    return None


def generate_text(prompt: str, system_instruction: str = "") -> Optional[str]:
    """Generate a plain-text or markdown response from the configured LLM."""
    provider = active_llm_provider()
    if provider == "local":
        return None

    if provider == "gemini":
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.GEMINI_API_KEY)
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction or None,
                    temperature=0.3,
                ),
            )
            return response.text
        except Exception as exc:
            logger.warning("Gemini text generation failed: %s", exc)
            return None

    if provider == "openai":
        try:
            from openai import OpenAI

            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
            resp = client.chat.completions.create(
                model=settings.OPENAI_MODEL,
                messages=messages,
                temperature=0.3,
            )
            return resp.choices[0].message.content
        except Exception as exc:
            logger.warning("OpenAI text generation failed: %s", exc)
            return None

    return None
