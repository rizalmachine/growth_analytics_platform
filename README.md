# Growth Analytics Platform by rizalbu

> *Repo folder is still `growth-command-hub/`; the product is named **Growth Analytics Platform**.*

A premium **analytics command center** for *FitFlow Studios*, a fictional
12-studio fitness chain. Solarized light/dark themes, a 3D login landing,
executive scorecard, funnel explorer, channel economics, revenue forecasting,
a statistical anomaly scanner, live dbt data-quality + lineage, governed
multi-source data sync, and an **AI Analyst that answers in Indonesian or
English with real numbers, charts, and the SQL behind them — no API key
required**, with one-click upgrade to DeepSeek or Claude.

**Demo login:** `try` / `tryon`.

> **100% synthetic data. Fictional company.** No real brands, customers, or
> numbers. The warehouse is reused from the companion `funnel-warehouse`
> project (also synthetic).

> **100% synthetic data. Fictional company.** No real brands, customers, or
> numbers. The warehouse is reused from the companion `funnel-warehouse`
> project (also synthetic).

---

## Why it's interesting

- **AI Analyst that works with no key — and upgrades to a real LLM in one click.**
  A deterministic natural-language-to-SQL engine parses intent (metric ×
  dimension × period × comparison) from bilingual text, runs *parameterized,
  mart-only* queries, and returns prose + an ECharts chart + the query
  provenance. Open the ⚙️ settings to plug in **DeepSeek or Claude (Anthropic)**
  — or any OpenAI-compatible endpoint — and the model adds fluent narration on
  top. Every number still comes from the engine ("no naked numbers").
- **Connect data from anywhere.** A Data Sources page presents a connector
  catalog — Postgres, BigQuery, Snowflake, S3/data-lake, Sheets, Excel, REST,
  Kafka — framed as one governed semantic layer the AI Analyst queries across.
- **Premium, themeable UI.** Light/dark toggle, command palette (⌘K), Sankey
  acquisition flow, a city×month CR heatmap, an interactive dbt lineage graph,
  animated KPI counters, and 3D card tilt.
- **It finds the story itself.** A rolling z-score scanner flags that
  *Crestline's* lead-quality collapses from September (−27.5%, z ≈ −7.4) while
  blended averages stay flat. The AI explains *why* (largest-drag channel),
  and the insight deep-links into a pre-filtered funnel view.
- **Real data engineering on screen.** The Data Quality page parses live dbt
  artifacts (`manifest.json`, `run_results.json`): test pass rates, freshness,
  and an interactive **lineage graph** (staging → marts).
- **Governed spreadsheet ingestion (Sheet Sync).** Ops keep working in
  spreadsheets; the hub ingests them with per-sheet contracts, **schema-drift
  quarantine + mapping suggestions**, row validation, idempotent MERGE,
  snapshots, and **deletion detection**.
- **Premium UX.** Command palette (⌘K), streaming chat with inline charts,
  sparkline KPIs with MoM deltas, skeleton loaders, CSV export, a guided demo
  tour (`?tour=1`), reduced-motion support.

## Stack

FastAPI · DuckDB (read-only) · vanilla JS SPA + ECharts · pytest. No build
step, no framework lock-in. Everything runs locally.

## Connect a real AI model (optional)

The chat works fully with **zero configuration**. To add LLM narration, click
the ⚙️ icon (top-right) → pick a provider → paste your key → *Test & connect*:

| Provider | Picks | Default model |
|---|---|---|
| **DeepSeek** | OpenAI-compatible | `deepseek-chat` |
| **Claude** | Anthropic `/v1/messages` | `claude-opus-4-8` (or `claude-haiku-4-5`, `claude-sonnet-4-6`) |
| **OpenAI-compat** | OpenAI / OpenRouter / Groq / Ollama | `gpt-4o-mini` |

The key stays in server memory for the session only — never sent to the
browser, never committed. You can also preset it via `.env` (see `.env.example`).

## Quickstart

```bash
cd growth-command-hub
uv venv -p 3.12 .venv
uv pip install -r requirements.txt

# (the warehouse comes from ../funnel-warehouse, already built)
# initialize the Sheet Sync demo (emulated messy spreadsheets):
.venv/Scripts/python -m sheetsync.seed
.venv/Scripts/python -m sheetsync.run

# run the app
.venv/Scripts/python -m uvicorn app.main:app --port 8077
# open http://127.0.0.1:8077          (add ?tour=1 for the guided tour)
```

(macOS/Linux: use `.venv/bin/...`.)

## Pages

| Section | Page | Highlights |
|---|---|---|
| Analytics | Overview | KPI tiles + MoM deltas, revenue vs spend, auto-insights feed |
| | Funnel Explorer | conversion funnel, stage drop-off, lead→purchase lag |
| | Channels & Spend | CAC/CPL/ROAS league, spend→revenue scatter, SCD2 history |
| | Studios | league table with target attainment bars |
| | Revenue & Targets | plan-mix stack, attainment vs target, price-book changes |
| Data Science | Forecast | 3-method forecast + **rolling-origin backtest (MAPE)** |
| | Anomalies | rolling z-score scanner across city/metric |
| Engineering | Data Quality | dbt tests, freshness, **live lineage graph** |
| | Sheet Sync | contracts, drift quarantine, deletion detection |
| Everywhere | AI Analyst | streaming chat, charts in-bubble, SQL provenance |

## Ask the AI Analyst (examples)

```
revenue Brightwater Q3
kenapa CR Crestline turun September?
CAC per channel last month
which studios miss target?
forecast next month revenue
```

## Architecture

```
Browser SPA (web/) ──fetch──▶ FastAPI (app/)
  ECharts, ⌘K, chat            ├─ queries.py   parameterized, mart-only SQL
                              ├─ analyst.py   NLQ engine (tier-1) ─┐
  SSE stream  ◀───────────────┤  llm.py       optional narration  │ no naked
                              ├─ insights.py  z-score + forecast   │ numbers
                              ├─ quality.py   dbt artifact parser  │
                              └─ rate_limit   token bucket         ┘
                                   │ read-only
                                   ▼
        DuckDB warehouse (../funnel-warehouse)   +   sheetsync/ (governed CSV→DuckDB)
```

## Tests

```bash
.venv/Scripts/python -m pytest tests/ -q      # 15 tests: NLQ, anomaly, forecast, sheet-sync
```

## Docs

- [ADR-001 — Two-tier AI Analyst (deterministic-first)](docs/adr/001-two-tier-analyst.md)
- [Demo capture checklist + LinkedIn drafts](docs/linkedin_kit.md)

## Privacy

Built as an anonymized, upgraded reimagining of a generic growth-ops pattern.
No employer, brand, product, or person names; no real schemas or data. All
figures synthetic. The optional Google Sheets connector is the only path that
touches external data and is off by default.
