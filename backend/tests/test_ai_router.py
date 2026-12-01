"""Focused tests for the Gemini and Groq interview proxy."""

import asyncio
import json
import os
import unittest
from io import BytesIO
from unittest.mock import patch

from fastapi import HTTPException

from routers import ai


class AiRouterTests(unittest.IsolatedAsyncioTestCase):
    async def test_gemini_uses_selected_model_system_and_history(self) -> None:
        captured = {}

        def fake_urlopen(request, timeout):
            captured["url"] = request.full_url
            captured["body"] = json.loads(request.data)
            captured["key"] = request.get_header("X-goog-api-key")
            return BytesIO(json.dumps({"candidates": [{"content": {"parts": [{"text": "I would begin with a clear forecast."}]}}]}).encode())

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}), patch.object(ai, "urlopen", fake_urlopen):
            response = await ai.chat(ai.ChatRequest(
                provider="Google Gemini", model="gemini-2.5-flash", prompt="What is your first step?",
                system="You are Hena, Finance Manager.", history=[ai.ChatTurn(role="user", content="Hello"), ai.ChatTurn(role="assistant", content="Hi, I am Hena.")],
            ))

        self.assertEqual(response["text"], "I would begin with a clear forecast.")
        self.assertIn("gemini-2.5-flash:generateContent", captured["url"])
        self.assertEqual(captured["key"], "test-key")
        self.assertEqual([turn["role"] for turn in captured["body"]["contents"]], ["user", "model", "user"])

    async def test_groq_uses_selected_model_and_conversation_history(self) -> None:
        captured = {}

        def fake_urlopen(request, timeout):
            captured["body"] = json.loads(request.data)
            captured["auth"] = request.get_header("Authorization")
            return BytesIO(json.dumps({"choices": [{"message": {"content": "I would start by understanding the audience."}}]}).encode())

        with patch.dict(os.environ, {"GROQ_API_KEY": "test-key"}), patch.object(ai, "urlopen", fake_urlopen):
            response = await ai.chat(ai.ChatRequest(
                provider="Groq", model="llama-3.3-70b-versatile", prompt="How would you plan a campaign?",
                history=[ai.ChatTurn(role="user", content="Hello"), ai.ChatTurn(role="assistant", content="Hi, I am Maya.")],
            ))

        self.assertIn("audience", response["text"])
        self.assertEqual(captured["body"]["model"], "llama-3.3-70b-versatile")
        self.assertEqual(captured["auth"], "Bearer test-key")
        self.assertEqual([turn["role"] for turn in captured["body"]["messages"]], ["user", "assistant", "user"])

    async def test_missing_provider_key_returns_configuration_error(self) -> None:
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(HTTPException) as raised:
                await ai.chat(ai.ChatRequest(provider="Google Gemini", model="gemini-2.5-flash", prompt="Introduce yourself"))
        self.assertEqual(raised.exception.status_code, 503)

    async def test_invalid_model_identifier_is_rejected(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            await ai.chat(ai.ChatRequest(provider="Groq", model="../../escape", prompt="Hello"))
        self.assertEqual(raised.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()
