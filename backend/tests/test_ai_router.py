"""Tests for the Gemini and Groq chat endpoint used by recruitment interviews."""

import json
import os
import unittest
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import patch

import httpx
from fastapi import FastAPI
from groq import (
    APIConnectionError,
    APITimeoutError,
    AuthenticationError,
    InternalServerError,
    PermissionDeniedError,
    RateLimitError,
    __version__ as GROQ_SDK_VERSION,
)

from routers import ai


def test_app() -> FastAPI:
    app = FastAPI()
    app.include_router(ai.router, prefix="/api/ai")
    return app


class FakeAsyncGroq:
    options: dict = {}
    calls: list[dict] = []
    response_text = "A thoughtful interview response."
    error: Exception | None = None

    def __init__(self, **options):
        type(self).options = options
        self.chat = SimpleNamespace(completions=SimpleNamespace(create=self.create))

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def create(self, **request):
        type(self).calls.append(request)
        if type(self).error:
            raise type(self).error
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=type(self).response_text))])


class AiRouterTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        FakeAsyncGroq.calls = []
        FakeAsyncGroq.options = {}
        FakeAsyncGroq.response_text = "A thoughtful interview response."
        FakeAsyncGroq.error = None
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=test_app()),
            base_url="http://testserver",
        )
        self.client_context = patch.object(ai, "AsyncGroq", FakeAsyncGroq)
        self.client_context.start()
        self.addCleanup(self.client_context.stop)

    async def asyncTearDown(self):
        await self.client.aclose()

    async def test_groq_minimal_chat_uses_sdk_model_and_vyora_user_agent(self) -> None:
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}):
            response = await self.client.post("/api/ai/chat", json={
                "provider": "Groq",
                "model": "openai/gpt-oss-120b",
                "prompt": "Reply with one word.",
            })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"text": "A thoughtful interview response."})
        self.assertEqual(FakeAsyncGroq.options["api_key"], "test-key")
        self.assertEqual(FakeAsyncGroq.options["max_retries"], 0)
        self.assertEqual(FakeAsyncGroq.options["timeout"], 60.0)
        self.assertEqual(FakeAsyncGroq.options["default_headers"]["User-Agent"], f"groq-python/{GROQ_SDK_VERSION} VYORA/1.0 (FastAPI)")
        self.assertEqual(FakeAsyncGroq.calls[0]["model"], "openai/gpt-oss-120b")
        self.assertEqual(FakeAsyncGroq.calls[0]["messages"], [{"role": "user", "content": "Reply with one word."}])

    async def test_recruitment_interview_endpoint_preserves_multi_turn_context(self) -> None:
        system = "You are a candidate. Do not invent qualifications."
        intro = "Introduce yourself as a candidate for the Technology Lead role."
        follow_up = "How would you prioritize reliability work?"
        FakeAsyncGroq.response_text = "I would start with the user impact and available evidence."

        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}):
            first = await self.client.post("/api/ai/chat", json={
                "provider": "Groq", "model": "openai/gpt-oss-120b", "system": system, "prompt": intro,
            })
            self.assertEqual(first.status_code, 200)
            first_answer = first.json()["text"]

            second = await self.client.post("/api/ai/chat", json={
                "provider": "Groq", "model": "openai/gpt-oss-120b", "system": system,
                "history": [
                    {"role": "user", "content": intro},
                    {"role": "assistant", "content": first_answer},
                ],
                "prompt": follow_up,
            })

        self.assertEqual(second.status_code, 200)
        self.assertEqual(len(FakeAsyncGroq.calls), 2)
        self.assertEqual(
            FakeAsyncGroq.calls[1]["messages"],
            [
                {"role": "system", "content": system},
                {"role": "user", "content": intro},
                {"role": "assistant", "content": first_answer},
                {"role": "user", "content": follow_up},
            ],
        )

    async def test_gemini_interview_path_still_works(self) -> None:
        captured = {}

        def fake_urlopen(request, timeout):
            captured["url"] = request.full_url
            captured["body"] = json.loads(request.data)
            captured["key"] = request.get_header("X-goog-api-key")
            return BytesIO(json.dumps({"candidates": [{"content": {"parts": [{"text": "Gemini candidate reply."}]}}]}).encode())

        with patch.dict(os.environ, {"GEMINI_API_KEY": "gemini-test-key"}), patch.object(ai, "urlopen", fake_urlopen):
            response = await self.client.post("/api/ai/chat", json={
                "provider": "Google Gemini", "model": "gemini-2.5-flash",
                "system": "You are a candidate.", "prompt": "Introduce yourself.",
            })

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"text": "Gemini candidate reply."})
        self.assertEqual(captured["key"], "gemini-test-key")
        self.assertIn("gemini-2.5-flash:generateContent", captured["url"])

    async def test_groq_status_errors_keep_status_and_sanitized_message_for_frontend(self) -> None:
        request = httpx.Request("POST", "https://api.groq.com/openai/v1/chat/completions")
        body = {"error": {
            "message": "Model is unavailable; received gsk_do_not_leak",
            "type": "permissions_error",
            "code": "model_permission_blocked_project",
            "api_key": "gsk_sensitive_field",
        }}
        upstream_response = httpx.Response(
            403,
            request=request,
            headers={"x-request-id": "request-123", "cf-ray": "ray-456"},
            json=body,
        )
        FakeAsyncGroq.error = PermissionDeniedError("denied", response=upstream_response, body=body)

        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key", "APP_ENV": "development"}):
            with self.assertLogs("vyora.ai", level="ERROR") as logs:
                response = await self.client.post("/api/ai/chat", json={
                    "provider": "Groq", "model": "openai/gpt-oss-120b", "prompt": "Interview question",
                })

        self.assertEqual(response.status_code, 403)
        self.assertIn("Model is unavailable", response.json()["detail"])
        self.assertNotIn("gsk_", response.text)
        self.assertIn("request-123", logs.output[0])
        self.assertIn("openai/gpt-oss-120b", logs.output[0])
        self.assertIn("[REDACTED]", logs.output[0])
        self.assertNotIn("gsk_", logs.output[0])
        self.assertNotIn("Authorization", logs.output[0])

    async def test_auth_rate_limit_server_timeout_and_connection_errors_are_distinct(self) -> None:
        url = "https://api.groq.com/openai/v1/chat/completions"
        request = httpx.Request("POST", url)

        cases = [
            (401, AuthenticationError, "Invalid API key"),
            (429, RateLimitError, "Rate limit reached"),
            (503, InternalServerError, "Upstream unavailable"),
        ]
        for status, error_type, message in cases:
            with self.subTest(status=status):
                body = {"error": {"message": message}}
                upstream_response = httpx.Response(status, request=request, json=body)
                FakeAsyncGroq.error = error_type(message, response=upstream_response, body=body)
                with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}):
                    response = await self.client.post("/api/ai/chat", json={
                        "provider": "Groq", "model": "openai/gpt-oss-120b", "prompt": "Interview question",
                    })
                self.assertEqual(response.status_code, status)
                self.assertIn(message, response.json()["detail"])

        FakeAsyncGroq.error = APITimeoutError(request)
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}):
            timeout_response = await self.client.post("/api/ai/chat", json={
                "provider": "Groq", "model": "openai/gpt-oss-120b", "prompt": "Interview question",
            })
        self.assertEqual(timeout_response.status_code, 504)
        self.assertIn("timed out", timeout_response.json()["detail"])

        FakeAsyncGroq.error = APIConnectionError(message="offline", request=request)
        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}):
            connection_response = await self.client.post("/api/ai/chat", json={
                "provider": "Groq", "model": "openai/gpt-oss-120b", "prompt": "Interview question",
            })
        self.assertEqual(connection_response.status_code, 502)
        self.assertIn("connect to Groq", connection_response.json()["detail"])

    async def test_missing_key_and_invalid_model_are_rejected(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            missing_key = await self.client.post("/api/ai/chat", json={
                "provider": "Groq", "model": "openai/gpt-oss-120b", "prompt": "Hello",
            })
        self.assertEqual(missing_key.status_code, 503)

        invalid_model = await self.client.post("/api/ai/chat", json={
            "provider": "Groq", "model": "../../escape", "prompt": "Hello",
        })
        self.assertEqual(invalid_model.status_code, 400)


if __name__ == "__main__":
    unittest.main()
