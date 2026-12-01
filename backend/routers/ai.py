"""Server-side proxy for configured Gemini and Groq models."""

import os
import asyncio
import json
import re
from typing import Literal
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=10000)


class ChatRequest(BaseModel):
    provider: str = Field(min_length=1, max_length=40)
    model: str = Field(min_length=1, max_length=120)
    prompt: str = Field(min_length=1, max_length=20000)
    system: str = Field(default="", max_length=5000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=40)


@router.get("/providers")
def provider_status() -> dict[str, bool]:
    return {
        "Google Gemini": bool(os.getenv("GEMINI_API_KEY")),
        "Groq": bool(os.getenv("GROQ_API_KEY")),
    }


@router.post("/chat")
async def chat(payload: ChatRequest) -> dict[str, str]:
    if not re.fullmatch(r"[A-Za-z0-9._:-]{1,120}", payload.model):
        raise HTTPException(status_code=400, detail="Invalid model identifier")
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
    elif payload.provider == "Groq":
        key = os.getenv("GROQ_API_KEY")
        if not key:
            raise HTTPException(status_code=503, detail="Groq is not configured on the server")
        url = "https://api.groq.com/openai/v1/chat/completions"
        messages = ([{"role": "system", "content": payload.system}] if payload.system else [])
        messages.extend({"role": item.role, "content": item.content} for item in payload.history)
        if not messages or messages[-1].get("content") != payload.prompt:
            messages.append({"role": "user", "content": payload.prompt})
        body = {"model": payload.model, "messages": messages, "temperature": 0.7}
        headers = {"Authorization": f"Bearer {key}"}
    else:
        raise HTTPException(status_code=400, detail="Supported providers are Google Gemini and Groq")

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
        if payload.provider == "Google Gemini":
            answer = "".join(part.get("text", "") for part in result["candidates"][0]["content"]["parts"])
        else:
            answer = result["choices"][0]["message"]["content"]
        return {"text": answer}
    except TimeoutError:
        raise HTTPException(status_code=504, detail=f"{payload.provider} request timed out") from None
    except HTTPError as error:
        # Do not forward provider response bodies, which can contain sensitive diagnostics.
        if error.code in (401, 403):
            raise HTTPException(status_code=error.code, detail=f"{payload.provider} rejected its API key or request permissions") from None
        if error.code == 429:
            raise HTTPException(status_code=429, detail=f"{payload.provider} rate limit reached; try again shortly") from None
        raise HTTPException(status_code=502, detail=f"{payload.provider} request failed ({error.code})") from None
    except URLError:
        raise HTTPException(status_code=502, detail=f"Could not reach {payload.provider}") from None
    except (KeyError, IndexError, TypeError, json.JSONDecodeError):
        raise HTTPException(status_code=502, detail=f"{payload.provider} returned an unexpected response") from None
