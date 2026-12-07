"""Server-side proxy for configured Gemini and Groq models."""

import os
import asyncio
import json
import logging
import re
from typing import Literal
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit, urlunsplit
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException
from groq import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AsyncGroq,
    AuthenticationError,
    InternalServerError,
    PermissionDeniedError,
    RateLimitError,
    __version__ as GROQ_SDK_VERSION,
)
from pydantic import BaseModel, Field

router = APIRouter()
logger = logging.getLogger("vyora.ai")


def _sanitize_log_value(value: object) -> object:
    """Redact secret-like fields and tokens before writing provider errors to logs."""
    if isinstance(value, dict):
        sanitized = {}
        for key, item in value.items():
            name = str(key)
            if re.search(r"api.?key|(^|_)key($|_)|authorization|access.?token|refresh.?token|secret|password|credential", name, re.I):
                sanitized[name] = "[REDACTED]"
            else:
                sanitized[name] = _sanitize_log_value(item)
        return sanitized
    if isinstance(value, list):
        return [_sanitize_log_value(item) for item in value]
    if isinstance(value, str):
        value = re.sub(r"(?i)\bBearer\s+[^\s\"']+", "Bearer [REDACTED]", value)
        value = re.sub(r"\bgsk_[A-Za-z0-9_-]+", "[REDACTED]", value)
        value = re.sub(r"\bsk-[A-Za-z0-9_-]+", "[REDACTED]", value)
        return value
    return value


def _sanitize_endpoint(url: str) -> str:
    parts = urlsplit(url)
    return urlunsplit((parts.scheme, parts.hostname or "", parts.path, "", ""))


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=10000)


class ChatRequest(BaseModel):
    provider: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=120)
    prompt: str = Field(min_length=1, max_length=20000)
    system: str = Field(default="", max_length=5000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=40)


def _safe_groq_body(response: object) -> object:
    try:
        body = response.json()
    except (AttributeError, ValueError):
        try:
            body = response.text
        except AttributeError:
            body = "<empty response body>"
    return _sanitize_log_value(body)


def _groq_error_detail(status_code: int, body: object) -> str:
    error_body = body.get("error") if isinstance(body, dict) else None
    message = error_body.get("message") if isinstance(error_body, dict) else None
    code = error_body.get("code") if isinstance(error_body, dict) else None
    if not isinstance(message, str) and isinstance(body, dict):
        message = body.get("message")
    if isinstance(message, str) and message.strip():
        detail = message.strip()
        if isinstance(code, str) and code not in detail:
            detail = f"{detail} (Groq code: {code})"
        return detail[:1000]
    if isinstance(body, str) and body.strip():
        return body.strip()[:1000]
    defaults = {
        401: "Groq authentication failed.",
        403: "Groq denied this request. Check model terms and project or organization permissions.",
        429: "Groq rate limit reached. Try again shortly.",
    }
    if status_code >= 500:
        return f"Groq server error (HTTP {status_code}). Try again shortly."
    return defaults.get(status_code, f"Groq request failed (HTTP {status_code}).")


def _raise_groq_status_error(error: APIStatusError, model: str) -> None:
    response = error.response
    body = _safe_groq_body(response)
    endpoint = _sanitize_endpoint(str(response.request.url))
    request_ids = {
        name.lower(): _sanitize_log_value(value)
        for name, value in response.headers.items()
        if name.lower() in {"x-request-id", "request-id", "x-groq-request-id", "cf-ray"}
    }
    development_mode = os.getenv("APP_ENV", "development").lower() in {"development", "dev", "local"}
    if development_mode:
        logger.error(
            "Groq API rejection: status=%s model=%s endpoint=%s request_ids=%s response_body=%s",
            error.status_code,
            model,
            endpoint,
            request_ids or "<none>",
            json.dumps(body, ensure_ascii=False, sort_keys=True),
        )
    raise HTTPException(status_code=error.status_code, detail=_groq_error_detail(error.status_code, body)) from None


async def _groq_chat(payload: ChatRequest, key: str) -> dict[str, str]:
    messages: list[dict[str, str]] = []
    if payload.system:
        messages.append({"role": "system", "content": payload.system})
    messages.extend({"role": turn.role, "content": turn.content} for turn in payload.history)
    if not messages or messages[-1]["content"] != payload.prompt:
        messages.append({"role": "user", "content": payload.prompt})

    try:
        async with AsyncGroq(
            api_key=key,
            timeout=60.0,
            max_retries=0,
            default_headers={"User-Agent": f"groq-python/{GROQ_SDK_VERSION} VYORA/1.0 (FastAPI)"},
        ) as client:
            completion = await client.chat.completions.create(
                model=payload.model,
                messages=messages,
                temperature=0.7,
            )
        answer = completion.choices[0].message.content
        if not answer:
            raise HTTPException(status_code=502, detail="Groq returned an empty response.")
        return {"text": answer}
    except APITimeoutError:
        raise HTTPException(status_code=504, detail="Groq request timed out after 60 seconds.") from None
    except AuthenticationError as error:
        _raise_groq_status_error(error, payload.model)
    except PermissionDeniedError as error:
        _raise_groq_status_error(error, payload.model)
    except RateLimitError as error:
        _raise_groq_status_error(error, payload.model)
    except InternalServerError as error:
        _raise_groq_status_error(error, payload.model)
    except APIStatusError as error:
        _raise_groq_status_error(error, payload.model)
    except APIConnectionError:
        raise HTTPException(status_code=502, detail="Could not connect to Groq. Check the backend network connection and retry.") from None


@router.get("/providers")
def provider_status() -> dict[str, bool]:
    return {
        "Google Gemini": bool(os.getenv("GEMINI_API_KEY")),
        "Groq": bool(os.getenv("GROQ_API_KEY")),
    }


@router.post("/chat")
async def chat(payload: ChatRequest) -> dict[str, str]:
    model_parts = payload.model.split("/")
    if (
        len(model_parts) > 2
        or any(part in {"", ".", ".."} for part in model_parts)
        or any(not re.fullmatch(r"[A-Za-z0-9._:-]{1,120}", part) for part in model_parts)
    ):
        raise HTTPException(status_code=400, detail="Invalid model identifier")
    if payload.provider not in {"Google Gemini", "Groq"}:
        raise HTTPException(status_code=400, detail="Supported providers are Google Gemini and Groq")
    if payload.provider == "Groq":
        key = os.getenv("GROQ_API_KEY")
        if not key:
            raise HTTPException(status_code=503, detail="Groq is not configured on the server")
        return await _groq_chat(payload, key)

    if payload.provider == "Google Gemini":
        key = os.getenv("GEMINI_API_KEY")
        if not key:
            raise HTTPException(status_code=503, detail="Google Gemini is not configured on the server")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{quote(payload.model, safe='')}:generateContent"
        contents = [{"role": "model" if item.role == "assistant" else "user", "parts": [{"text": item.content}]} for item in payload.history]
        if not contents or contents[-1]["parts"][0]["text"] != payload.prompt:
            contents.append({"role": "user", "parts": [{"text": payload.prompt}]})
        body = {"contents": contents}
        if payload.system:
            body["systemInstruction"] = {"parts": [{"text": payload.system}]}
        headers = {"x-goog-api-key": key}
    def send_request() -> dict:
        request = Request(
            url,
            data=json.dumps(body).encode("utf-8"),
            headers={**headers, "Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(request, timeout=60) as response:
            return json.loads(response.read().decode("utf-8"))

    try:
        result = await asyncio.to_thread(send_request)
        answer = "".join(part.get("text", "") for part in result["candidates"][0]["content"]["parts"])
        return {"text": answer}
    except TimeoutError:
        raise HTTPException(status_code=504, detail=f"{payload.provider} request timed out") from None
    except HTTPError as error:
        if error.code == 401:
            raise HTTPException(status_code=401, detail=f"{payload.provider} rejected its API key. Check the key in backend/.env and restart the API.") from None
        if error.code == 403:
            raise HTTPException(status_code=403, detail=f"{payload.provider} denied this request. Check the key's project and model permissions.") from None
        if error.code == 429:
            raise HTTPException(status_code=429, detail=f"{payload.provider} rate limit reached; try again shortly") from None
        raise HTTPException(status_code=502, detail=f"{payload.provider} request failed ({error.code})") from None
    except URLError:
        raise HTTPException(status_code=502, detail=f"Could not reach {payload.provider}") from None
    except (KeyError, IndexError, TypeError, json.JSONDecodeError):
        raise HTTPException(status_code=502, detail=f"{payload.provider} returned an unexpected response") from None
