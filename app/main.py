"""FastAPI app: JSON API for every page + the AI Analyst, and it serves the
static SPA. All heavy logic lives in the sibling modules; routes stay thin.
"""
from __future__ import annotations

import json
import time
import uuid
from pathlib import Path

from fastapi import FastAPI, Query, Request
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import agents, analyst, insights, llm, queries, quality
from .config import settings
from .llm import polish_stream
from .rate_limit import limiter

app = FastAPI(title="Growth Command Hub", version="1.0.0")
WEB = Path(__file__).resolve().parents[1] / "web"


def _filters(city, channel, studio, month_from, month_to) -> dict:
    return {k: v for k, v in {
        "city": city, "channel": channel, "studio": studio,
        "month_from": month_from, "month_to": month_to,
    }.items() if v}


@app.middleware("http")
async def access_log(request: Request, call_next):
    rid = uuid.uuid4().hex[:8]
    t0 = time.perf_counter()
    response = await call_next(request)
    dt = (time.perf_counter() - t0) * 1000
    if request.url.path.startswith("/api"):
        print(json.dumps({"rid": rid, "path": request.url.path,
                          "status": response.status_code, "ms": round(dt, 1)}))
    return response


# ---- meta ---------------------------------------------------------------

@app.get("/api/health")
def health():
    return {"status": "ok", "company": settings.company_name,
            "llm": llm.status(), "db": Path(settings.db_path).name}


@app.get("/api/meta")
def meta():
    d = queries.dimensions()
    return {"company": settings.company_name, "currency": settings.currency,
            "llm": llm.status(), **d}


class LLMSettings(BaseModel):
    provider: str | None = None      # anthropic | deepseek | openai
    api_key: str | None = None
    base_url: str | None = None
    model: str | None = None
    test: bool = False


@app.get("/api/settings/llm")
def get_llm_settings():
    return llm.status()


@app.post("/api/settings/llm")
def set_llm_settings(s: LLMSettings):
    if s.test and s.api_key:
        probe = llm.test_connection(s.model_dump())
        if not probe["ok"]:
            return JSONResponse({"ok": False, **probe}, status_code=400)
    llm.configure(s.provider, s.api_key, s.base_url, s.model)
    return {"ok": True, **llm.status()}


@app.post("/api/settings/llm/clear")
def clear_llm_settings():
    llm.configure(None, None, None, None)
    return {"ok": True, **llm.status()}


# ---- pages --------------------------------------------------------------

@app.get("/api/overview")
def overview(city: str = None, channel: str = None, studio: str = None,
             month_from: str = None, month_to: str = None):
    f = _filters(city, channel, studio, month_from, month_to)
    return {
        "kpis": queries.kpis_with_mom(f),
        "trend": queries.trend_monthly(f),
        "city_cr": queries.city_cr_matrix(),
        "insights": insights.insights_feed(),
    }


@app.get("/api/funnel")
def funnel(city: str = None, channel: str = None, studio: str = None,
           month_from: str = None, month_to: str = None):
    f = _filters(city, channel, studio, month_from, month_to)
    return {"funnel": queries.funnel(f), "cohort_lag": queries.cohort_lag(f),
            "kpis": queries.kpis(f)}


@app.get("/api/channels")
def channels(city: str = None, channel: str = None, studio: str = None,
             month_from: str = None, month_to: str = None):
    f = _filters(city, channel, studio, month_from, month_to)
    return {"league": queries.channel_league(f),
            "mix": queries.channel_mix_monthly(),
            "scd2": queries.scd2_channel_history()}


@app.get("/api/studios")
def studios(city: str = None, channel: str = None, studio: str = None,
            month_from: str = None, month_to: str = None):
    f = _filters(city, channel, studio, month_from, month_to)
    return {"league": queries.studio_league(f)}


@app.get("/api/revenue")
def revenue():
    return {"plan_mix": queries.plan_mix_monthly(),
            "attainment": queries.attainment_by_city(),
            "price_changes": queries.price_changes()}


@app.get("/api/forecast")
def forecast(horizon: int = Query(3, ge=1, le=6)):
    return insights.forecast_revenue(horizon)


@app.get("/api/anomalies")
def anomalies():
    return {"anomalies": insights.scan_anomalies(),
            "city_cr": queries.city_cr_matrix()}


@app.get("/api/quality")
def data_quality():
    return {"summary": quality.build_summary(),
            "tests": quality.test_breakdown(),
            "freshness": quality.mart_freshness(),
            "lineage": quality.lineage_graph()}


@app.get("/api/geo")
def geo():
    import json
    p = WEB.parent / "data" / "geo" / "flows.json"
    if not p.exists():
        return {"available": False}
    return {"available": True, **json.loads(p.read_text(encoding="utf-8"))}


@app.get("/api/agents")
def agents_roster():
    return agents.roster()


@app.get("/api/sheets")
def sheets_status():
    try:
        from sheetsync import engine
        return engine.status()
    except Exception as e:
        return {"available": False, "error": str(e)}


@app.post("/api/sheets/sync")
def sheets_sync():
    try:
        from sheetsync import engine
        results = engine.sync_all()
        return {"ok": True, "results": results, "status": engine.status()}
    except Exception as e:
        return JSONResponse({"ok": False, "error": str(e)}, status_code=500)


# ---- AI analyst ---------------------------------------------------------

@app.post("/api/ask")
async def ask(request: Request):
    ip = request.client.host if request.client else "anon"
    ok, info = limiter.allow(ip)
    if not ok:
        return JSONResponse({"error": "rate_limited", **info}, status_code=429)
    body = await request.json()
    q = (body.get("question") or "").strip()
    if not q:
        return JSONResponse({"error": "empty question"}, status_code=400)
    ans = analyst.answer(q)
    ans["llm_available"] = llm.enabled()
    return ans


@app.post("/api/ask/stream")
async def ask_stream(request: Request):
    """SSE: deterministic facts first (instant), then optional LLM narration."""
    ip = request.client.host if request.client else "anon"
    ok, info = limiter.allow(ip)
    if not ok:
        return JSONResponse({"error": "rate_limited", **info}, status_code=429)
    body = await request.json()
    q = (body.get("question") or "").strip()
    persona = agents.persona(body.get("agent")) if body.get("agent") else None
    ans = analyst.answer(q)

    def gen():
        # 1) ship the structured answer immediately (chart/table/provenance)
        yield f"event: answer\ndata: {json.dumps(ans, default=str)}\n\n"
        # 2) narrate (real LLM if configured, else the deterministic text)
        if llm.enabled():
            for chunk in polish_stream(q, ans, persona):
                yield f"event: token\ndata: {json.dumps({'t': chunk})}\n\n"
        else:
            yield f"event: token\ndata: {json.dumps({'t': ans['text']})}\n\n"
        yield "event: done\ndata: {}\n\n"

    return StreamingResponse(gen(), media_type="text/event-stream")


# ---- static SPA (mounted last so /api wins) -----------------------------

@app.get("/")
def index():
    return FileResponse(WEB / "index.html")


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
