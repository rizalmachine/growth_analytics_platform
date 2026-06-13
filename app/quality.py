"""Data-quality / observability layer. Parses the dbt artifacts produced by
the funnel-warehouse build (manifest.json + run_results.json) to show test
results, freshness, row counts, and a real lineage graph. This is the page
that signals 'this person ships governed data, not just charts'.
"""
from __future__ import annotations

import json
from pathlib import Path

from . import db
from .config import settings


def _load(name: str) -> dict | None:
    p = Path(settings.dbt_target) / name
    if not p.exists():
        return None
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return None


def build_summary() -> dict:
    rr = _load("run_results.json")
    man = _load("manifest.json")
    if not rr:
        return {"available": False}
    results = rr.get("results", [])
    tests = [r for r in results if r.get("unique_id", "").startswith("test.")]
    models = [r for r in results if r.get("unique_id", "").startswith("model.")]
    passed = sum(1 for t in tests if t.get("status") == "pass")
    failed = sum(1 for t in tests if t.get("status") in ("fail", "error"))
    gen_at = (man or {}).get("metadata", {}).get("generated_at")
    elapsed = rr.get("elapsed_time")
    return {
        "available": True,
        "generated_at": gen_at,
        "elapsed_time": round(elapsed, 2) if elapsed else None,
        "tests_total": len(tests),
        "tests_passed": passed,
        "tests_failed": failed,
        "models_built": len(models),
        "pass_rate": round(passed / len(tests) * 100, 1) if tests else None,
        "dbt_version": rr.get("metadata", {}).get("dbt_version"),
    }


def test_breakdown() -> list[dict]:
    """Group tests by the type encoded in their name (unique/not_null/...)."""
    rr = _load("run_results.json")
    if not rr:
        return []
    groups: dict[str, dict] = {}
    for r in rr.get("results", []):
        uid = r.get("unique_id", "")
        if not uid.startswith("test."):
            continue
        name = uid.split(".")[2] if len(uid.split(".")) > 2 else uid
        kind = "other"
        for k in ("not_null", "unique", "relationships", "accepted_values",
                  "funnel_monotonicity", "assert"):
            if k in name:
                kind = k
                break
        g = groups.setdefault(kind, {"kind": kind, "total": 0, "passed": 0})
        g["total"] += 1
        if r.get("status") == "pass":
            g["passed"] += 1
    return sorted(groups.values(), key=lambda x: -x["total"])


def mart_freshness() -> list[dict]:
    """Row counts + max date per mart, straight from the warehouse."""
    out = []
    specs = [
        ("fct_funnel_daily", "main_marts.fct_funnel_daily", "date_day"),
        ("fct_revenue", "main_marts.fct_revenue", "sold_date"),
        ("fct_ad_spend", "main_marts.fct_ad_spend", "date_day"),
        ("mart_executive_scorecard", "main_marts.mart_executive_scorecard", None),
        ("dim_studio", "main_marts.dim_studio", None),
        ("dim_channel", "main_marts.dim_channel", None),
    ]
    for label, tbl, datecol in specs:
        try:
            n = db.scalar(f"select count(*) from {tbl}")
            maxd = db.scalar(f"select max({datecol}) from {tbl}") if datecol else None
            out.append({"table": label, "rows": n,
                        "max_date": str(maxd) if maxd else None})
        except Exception:
            out.append({"table": label, "rows": None, "max_date": None})
    return out


def lineage_graph() -> dict:
    """Build an ECharts-friendly node/edge graph from manifest parent_map,
    limited to this project's models + sources (staging -> marts)."""
    man = _load("manifest.json")
    if not man:
        return {"nodes": [], "links": [], "available": False}
    parent_map = man.get("parent_map", {})
    nodes_meta = {**man.get("nodes", {}), **man.get("sources", {})}

    layer_of = {"source": 0, "staging": 1, "intermediate": 2, "marts": 3}

    def short(uid: str) -> str:
        return uid.split(".")[-1]

    def layer(uid: str) -> int:
        if uid.startswith("source."):
            return 0
        meta = nodes_meta.get(uid, {})
        path = (meta.get("path") or "")
        for k, v in layer_of.items():
            if k in path or k in uid:
                return v
        return 2

    keep = [u for u in parent_map
            if u.startswith(("model.", "source.")) and "test" not in u]
    nodes, links = [], []
    cats = ["source", "staging", "intermediate", "marts"]
    for uid in keep:
        lyr = layer(uid)
        nodes.append({"id": short(uid), "name": short(uid),
                      "category": lyr, "layer": cats[lyr]})
        for parent in parent_map.get(uid, []):
            if parent.startswith(("model.", "source.")) and "test" not in parent:
                links.append({"source": short(parent), "target": short(uid)})
    return {"nodes": nodes, "links": links, "categories": cats,
            "available": True}
