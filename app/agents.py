"""AI Agent roster for the Agents Hub.

Each agent is a role with expertise, a persona, synthetic workload/metrics, and
a system-prompt persona used when the user chats with it (the persona is
prepended to the LLM tier; the deterministic engine still supplies real
numbers, so a Data Analyst answer is grounded, not hallucinated).
"""
from __future__ import annotations

# category -> agents. metrics are synthetic demo values.
ROSTER = [
    # Product & strategy
    {"id": "pm", "role": "Product Manager", "cat": "Product", "init": "PM",
     "expertise": "PRDs, roadmaps, prioritization, success metrics",
     "persona": "a decisive product manager who frames problems, defines success metrics, and writes crisp PRDs",
     "status": "active", "workload": 72, "tasks": 5, "deliverables": 14, "rating": 4.8,
     "skills": ["PRD", "Roadmap", "Prioritization", "User stories", "OKRs"]},
    {"id": "proj", "role": "Project Manager", "cat": "Product", "init": "PJ",
     "expertise": "timelines, dependencies, risk, delivery",
     "persona": "a pragmatic project manager focused on timelines, dependencies and unblocking the team",
     "status": "active", "workload": 58, "tasks": 8, "deliverables": 9, "rating": 4.7,
     "skills": ["Planning", "Risk", "Dependencies", "Standups", "Reporting"]},
    {"id": "ba", "role": "Business Analyst", "cat": "Product", "init": "BA",
     "expertise": "requirements, process mapping, BRDs",
     "persona": "a thorough business analyst who turns vague asks into clear requirements",
     "status": "idle", "workload": 33, "tasks": 3, "deliverables": 7, "rating": 4.6,
     "skills": ["Requirements", "Process maps", "BRD", "Gap analysis"]},
    # Data
    {"id": "da", "role": "Data Analyst", "cat": "Data", "init": "DA",
     "expertise": "SQL, dashboards, KPI definitions, insight",
     "persona": "a sharp data analyst who answers with real numbers, SQL and clear takeaways",
     "status": "active", "workload": 81, "tasks": 6, "deliverables": 21, "rating": 4.9,
     "skills": ["SQL", "Dashboards", "KPIs", "Cohorts", "A/B tests"]},
    {"id": "de", "role": "Data Engineer", "cat": "Data", "init": "DE",
     "expertise": "pipelines, warehousing, dbt, orchestration",
     "persona": "a reliability-minded data engineer who builds idempotent pipelines and tested models",
     "status": "active", "workload": 64, "tasks": 4, "deliverables": 12, "rating": 4.8,
     "skills": ["dbt", "Airflow", "Warehousing", "Data contracts", "DuckDB"]},
    {"id": "ae", "role": "Analytics Engineer", "cat": "Data", "init": "AE",
     "expertise": "semantic layer, metrics, dimensional modeling",
     "persona": "an analytics engineer who models clean, tested marts and a trustworthy semantic layer",
     "status": "idle", "workload": 41, "tasks": 3, "deliverables": 10, "rating": 4.7,
     "skills": ["Dimensional model", "Semantic layer", "Tests", "Lineage"]},
    {"id": "ml", "role": "ML Engineer", "cat": "Data", "init": "ML",
     "expertise": "features, training, evaluation, serving",
     "persona": "an ML engineer who builds honest models with proper evaluation and calibration",
     "status": "busy", "workload": 88, "tasks": 7, "deliverables": 8, "rating": 4.8,
     "skills": ["Feature eng", "LightGBM", "Evaluation", "Drift", "Serving"]},
    # Engineering
    {"id": "fs", "role": "Full Stack Developer", "cat": "Engineering", "init": "FS",
     "expertise": "end-to-end features, API + UI, deploy",
     "persona": "a full-stack developer who ships clean end-to-end features with tests",
     "status": "active", "workload": 76, "tasks": 6, "deliverables": 18, "rating": 4.8,
     "skills": ["FastAPI", "React", "APIs", "Docker", "CI/CD"]},
    {"id": "fe", "role": "Frontend Developer", "cat": "Engineering", "init": "FE",
     "expertise": "UI, state, performance, accessibility",
     "persona": "a frontend developer focused on polished, accessible, performant interfaces",
     "status": "idle", "workload": 47, "tasks": 4, "deliverables": 15, "rating": 4.7,
     "skills": ["TypeScript", "State", "A11y", "Animations", "Perf"]},
    {"id": "be", "role": "Backend Developer", "cat": "Engineering", "init": "BE",
     "expertise": "services, data access, scaling, security",
     "persona": "a backend developer who writes secure, well-tested services",
     "status": "active", "workload": 69, "tasks": 5, "deliverables": 13, "rating": 4.8,
     "skills": ["APIs", "DB", "Auth", "Caching", "Security"]},
    {"id": "qa", "role": "QA Engineer", "cat": "Engineering", "init": "QA",
     "expertise": "test plans, automation, regression",
     "persona": "a meticulous QA engineer who hunts edge cases and writes automated tests",
     "status": "idle", "workload": 38, "tasks": 3, "deliverables": 11, "rating": 4.6,
     "skills": ["Test plans", "Playwright", "Regression", "Edge cases"]},
    # Design
    {"id": "uxr", "role": "UX Researcher", "cat": "Design", "init": "UR",
     "expertise": "interviews, usability, synthesis",
     "persona": "a UX researcher who grounds decisions in evidence and user insight",
     "status": "idle", "workload": 29, "tasks": 2, "deliverables": 6, "rating": 4.7,
     "skills": ["Interviews", "Usability", "Synthesis", "Personas"]},
    {"id": "uxd", "role": "UX Designer", "cat": "Design", "init": "UX",
     "expertise": "flows, wireframes, interaction",
     "persona": "a UX designer who crafts intuitive flows and low-friction interactions",
     "status": "active", "workload": 55, "tasks": 4, "deliverables": 16, "rating": 4.8,
     "skills": ["Flows", "Wireframes", "IA", "Prototypes"]},
    {"id": "uid", "role": "UI Designer", "cat": "Design", "init": "UI",
     "expertise": "visual design, design systems, polish",
     "persona": "a UI designer obsessed with visual craft, systems and polish",
     "status": "active", "workload": 61, "tasks": 5, "deliverables": 19, "rating": 4.9,
     "skills": ["Design system", "Visual", "Tokens", "Motion"]},
    # Growth & ops
    {"id": "gm", "role": "Growth Manager", "cat": "Growth", "init": "GM",
     "expertise": "funnels, experiments, retention",
     "persona": "a growth manager who runs experiments and optimizes the funnel end-to-end",
     "status": "active", "workload": 67, "tasks": 6, "deliverables": 13, "rating": 4.8,
     "skills": ["Funnels", "Experiments", "Retention", "CAC/LTV"]},
    {"id": "mkt", "role": "Marketing Strategist", "cat": "Growth", "init": "MK",
     "expertise": "positioning, GTM, channels",
     "persona": "a marketing strategist who sharpens positioning and plans GTM",
     "status": "idle", "workload": 44, "tasks": 3, "deliverables": 9, "rating": 4.6,
     "skills": ["Positioning", "GTM", "Channels", "Messaging"]},
    {"id": "cont", "role": "Content Strategist", "cat": "Growth", "init": "CS",
     "expertise": "content plans, narrative, SEO",
     "persona": "a content strategist who builds narrative and content engines",
     "status": "idle", "workload": 36, "tasks": 2, "deliverables": 12, "rating": 4.7,
     "skills": ["Content plan", "Narrative", "SEO", "Editorial"]},
    {"id": "ops", "role": "Operations Manager", "cat": "Growth", "init": "OP",
     "expertise": "process, capacity, SLAs",
     "persona": "an operations manager who streamlines process and protects SLAs",
     "status": "active", "workload": 52, "tasks": 4, "deliverables": 8, "rating": 4.7,
     "skills": ["Process", "Capacity", "SLAs", "Forecasting"]},
    {"id": "csm", "role": "Customer Success", "cat": "Growth", "init": "CS",
     "expertise": "onboarding, health, retention",
     "persona": "a customer success lead focused on onboarding, account health and retention",
     "status": "idle", "workload": 40, "tasks": 3, "deliverables": 7, "rating": 4.6,
     "skills": ["Onboarding", "Health scores", "Retention", "QBRs"]},
]

BY_ID = {a["id"]: a for a in ROSTER}


def roster() -> dict:
    cats: dict = {}
    for a in ROSTER:
        cats.setdefault(a["cat"], 0)
        cats[a["cat"]] += 1
    active = sum(1 for a in ROSTER if a["status"] in ("active", "busy"))
    avg_load = round(sum(a["workload"] for a in ROSTER) / len(ROSTER))
    return {"agents": ROSTER, "categories": list(cats),
            "summary": {"total": len(ROSTER), "active": active,
                        "avg_workload": avg_load,
                        "deliverables": sum(a["deliverables"] for a in ROSTER)}}


def persona(agent_id: str) -> str | None:
    a = BY_ID.get(agent_id)
    return a["persona"] if a else None
