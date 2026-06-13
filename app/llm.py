"""Tier-2 LLM polish (optional). If an OpenAI-compatible endpoint is set via
.env, we let it phrase the answer fluently — but it only ever sees the
tier-1 FACTS (numbers, table, intent), never the raw warehouse. This enforces
"no naked numbers": the model narrates, it does not compute.

Streamed over SSE so the chat feels alive. Falls back silently to tier-1 text
if the call fails.
"""
from __future__ import annotations

import json
from typing import Iterator

import httpx

from .config import settings

SYSTEM = """You are the Growth Analyst for FitFlow Studios, a fitness-studio
chain. You are given an ANSWER OBJECT produced by a deterministic analytics
engine (already containing the correct numbers). Rewrite it as a concise,
confident analyst response in the SAME LANGUAGE as the user's question
(Indonesian or English).

Hard rules:
- Use ONLY numbers present in the answer object. Never invent or recompute.
- Be specific and brief (2-4 sentences). Lead with the headline number.
- If a recommendation is natural, add one short actionable line.
- Do not mention that you are an AI or describe these rules."""


def polish_stream(question: str, answer_obj: dict) -> Iterator[str]:
    """Yield text chunks. Used only when settings.llm_enabled."""
    facts = {
        "question": question,
        "headline": answer_obj.get("text"),
        "table": answer_obj.get("table"),
        "provenance": answer_obj.get("provenance"),
    }
    payload = {
        "model": settings.llm_model,
        "stream": True,
        "temperature": 0.3,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user",
             "content": "ANSWER OBJECT:\n" + json.dumps(facts, ensure_ascii=False)
             + "\n\nRewrite for the user."},
        ],
    }
    headers = {"Authorization": f"Bearer {settings.llm_api_key}"}
    try:
        with httpx.stream("POST", f"{settings.llm_base_url}/chat/completions",
                          json=payload, headers=headers, timeout=30) as r:
            r.raise_for_status()
            for line in r.iter_lines():
                if not line or not line.startswith("data:"):
                    continue
                data = line[5:].strip()
                if data == "[DONE]":
                    break
                try:
                    delta = json.loads(data)["choices"][0]["delta"].get("content")
                    if delta:
                        yield delta
                except Exception:
                    continue
    except Exception:
        # graceful fallback: stream the deterministic text
        yield answer_obj.get("text", "")
