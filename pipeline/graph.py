"""
LangGraph pipeline definition (Slice E).

Orchestrates:
  load_profile -> collect -> dedup -> score -> explain -> persist

Every node is typed, failure-isolated, and observable via PipelineState.
"""
from __future__ import annotations

import asyncio
import json
import logging
from typing import Any, TypedDict

from langgraph.graph import END, StateGraph
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.config import get_settings
from api.models.application import Application
from api.models.job import Job
from api.profile import ProfileConfig, ProfileValidationError, load_profile
from api.schemas.job import JobCreate
from api.services.jobs import delete_untracked_fetched_jobs
from api.sources import SourcesConfig, load_sources
from collectors.base import BaseCollector
from collectors.normalise import sort_job_candidates
from llm.explainer import ExplainItem, JobExplainer, LLMJobAnalysis
from scorer.base import BaseScorer, ScoreResult

logger = logging.getLogger(__name__)


class ScoredCandidate(TypedDict):
    job: JobCreate
    score_result: ScoreResult
    analysis: LLMJobAnalysis | None


class PipelineState(TypedDict, total=False):
    # Inputs
    collectors: list[BaseCollector]
    db: AsyncSession
    scorer: BaseScorer
    explainer: JobExplainer
    profile_path: Any
    sources: SourcesConfig

    # Intermediate state
    profile: ProfileConfig | None
    raw_jobs: list[JobCreate]
    new_jobs: list[JobCreate]
    scored: list[ScoredCandidate]
    feedback_examples: list[str]
    unscored_db_jobs: list[Job]

    # Output counters & diagnostics
    fetched: int
    added: int
    updated: int
    skipped: int
    pruned: int
    errors: list[str]


async def load_profile_node(state: PipelineState) -> dict[str, Any]:
    errors = list(state.get("errors") or [])
    try:
        profile = load_profile(state.get("profile_path"))
        return {"profile": profile, "errors": errors}
    except ProfileValidationError as exc:
        logger.error("Pipeline aborted: %s", exc)
        errors.append(str(exc))
        return {"profile": None, "errors": errors}


async def collect_node(state: PipelineState) -> dict[str, Any]:
    collectors = state.get("collectors") or []
    errors = list(state.get("errors") or [])

    if not collectors:
        return {"raw_jobs": [], "fetched": 0, "errors": errors}

    results = await asyncio.gather(
        *(c.safe_fetch() for c in collectors),
        return_exceptions=True,
    )

    raw_jobs: list[JobCreate] = []
    for collector, res in zip(collectors, results, strict=False):
        if isinstance(res, BaseException):
            msg = f"Collector '{collector.name}' failed: {res}"
            logger.error(msg)
            errors.append(msg)
            continue
        raw_jobs.extend(res)

    return {"raw_jobs": raw_jobs, "fetched": len(raw_jobs), "errors": errors}


async def dedup_node(state: PipelineState) -> dict[str, Any]:
    db: AsyncSession = state["db"]
    raw_jobs = state.get("raw_jobs") or []
    sources = state.get("sources") or load_sources()
    max_per_company = sources.max_jobs_per_board

    # Opportunities are temporary discovery storage unless saved/applied, pasted, or linked to a task.
    # When collectors return fresh data, prune stale untracked fetched jobs so the feed stays current.
    pruned = 0
    if raw_jobs:
        pruned = await delete_untracked_fetched_jobs(db)

    stmt = select(Job.source_url, Job.company, Job.title)
    existing_rows = (await db.execute(stmt)).all()
    existing_urls = {r[0] for r in existing_rows if r[0]}
    existing_pairs = {(r[1].lower(), r[2].lower()) for r in existing_rows}
    company_counts: dict[str, int] = {}
    for _, comp, _ in existing_rows:
        key_c = comp.lower()
        company_counts[key_c] = company_counts.get(key_c, 0) + 1

    # Prioritize intern + most recently posted jobs across the fresh batch
    ordered_raw = sort_job_candidates(raw_jobs)

    new_jobs: list[JobCreate] = []
    seen_urls: set[str] = set()
    seen_pairs: set[tuple[str, str]] = set()
    skipped = 0

    for job in ordered_raw:
        comp_l = job.company.lower()
        pair = (comp_l, job.title.lower())
        if job.source_url and (job.source_url in existing_urls or job.source_url in seen_urls):
            skipped += 1
            continue
        if pair in existing_pairs or pair in seen_pairs:
            skipped += 1
            continue
        if company_counts.get(comp_l, 0) >= max_per_company:
            skipped += 1
            continue
        if job.source_url:
            seen_urls.add(job.source_url)
        seen_pairs.add(pair)
        company_counts[comp_l] = company_counts.get(comp_l, 0) + 1
        new_jobs.append(job)

    # Also find existing unscored jobs (e.g. manually pasted JDs) to score them
    unscored_stmt = select(Job).where(Job.score.is_(None), Job.is_demo == False)  # noqa: E712
    unscored_db_jobs = list((await db.execute(unscored_stmt)).scalars().all())

    # Fetch recent user ratings/reviews so Groq calibrates to real feedback
    fb_stmt = (
        select(Job.company, Job.title, Application.rating_stars, Application.rating_reason)
        .join(Application, Application.job_id == Job.id)
        .where(Application.rating_stars.is_not(None))
        .order_by(Application.updated_at.desc())
        .limit(6)
    )
    fb_rows = (await db.execute(fb_stmt)).all()
    feedback_examples = [
        f"{stars}★ on {title} at {company}: {reason or 'No note'}"
        for company, title, stars, reason in fb_rows
    ]

    # Enforce total cap per refresh
    max_total = load_sources().max_total_per_refresh
    new_jobs = new_jobs[:max_total]

    return {
        "new_jobs": new_jobs,
        "skipped": skipped,
        "pruned": pruned,
        "unscored_db_jobs": unscored_db_jobs,
        "feedback_examples": feedback_examples,
    }


async def score_node(state: PipelineState) -> dict[str, Any]:
    profile = state.get("profile")
    if profile is None:
        return {"scored": []}

    scorer = state.get("scorer") or BaseScorer()
    new_jobs = state.get("new_jobs") or []

    scored: list[ScoredCandidate] = []
    for job in new_jobs:
        result = scorer.score(job, profile)
        scored.append(
            {
                "job": job,
                "score_result": result,
                "analysis": None,
            }
        )

    return {"scored": scored}


async def explain_node(state: PipelineState) -> dict[str, Any]:
    profile = state.get("profile")
    scored = list(state.get("scored") or [])
    if profile is None or not scored:
        return {"scored": scored}

    settings = get_settings()
    explainer = state.get("explainer") or JobExplainer()

    # Free-tier protection: only explain promising matches, capped per run, bundled in batches
    eligible_indices = [
        idx
        for idx, item in enumerate(scored)
        if item["score_result"].score >= settings.groq_explain_min_score
    ]
    eligible_indices.sort(key=lambda i: scored[i]["score_result"].score, reverse=True)
    target_indices = eligible_indices[: settings.groq_max_explain_per_run]

    if target_indices:
        batch_items = [
            ExplainItem(
                company=scored[i]["job"].company,
                title=scored[i]["job"].title,
                location=scored[i]["job"].location,
                jd_text=scored[i]["job"].jd_text or "",
                score_result=scored[i]["score_result"],
            )
            for i in target_indices
        ]
        analyses = await explainer.explain_batch(
            batch_items,
            profile,
            feedback_examples=state.get("feedback_examples"),
        )
        for idx, analysis in zip(target_indices, analyses, strict=False):
            if analysis:
                scored[idx] = {**scored[idx], "analysis": analysis}

    return {"scored": scored}


async def persist_node(state: PipelineState) -> dict[str, Any]:
    db: AsyncSession = state["db"]
    profile = state.get("profile")
    scorer = state.get("scorer") or BaseScorer()
    explainer = state.get("explainer") or JobExplainer()
    scored = state.get("scored") or []
    unscored_db_jobs = state.get("unscored_db_jobs") or []

    added = 0
    for item in scored:
        j = item["job"]
        sr = item["score_result"]
        analysis = item["analysis"]
        reason = analysis.fit_summary if analysis and analysis.fit_summary else sr.card_reason
        stipend = j.stipend
        if (
            not stipend
            and analysis
            and analysis.salary_or_stipend
            and analysis.salary_or_stipend.lower() not in ("not mentioned", "none", "n/a")
        ):
            stipend = analysis.salary_or_stipend[:255]
        row = Job(
            company=j.company,
            title=j.title,
            location=j.location,
            season=j.season,
            family=j.family.value,
            level=j.level.value,
            level_label=j.level_label,
            score=sr.score,
            card_reason=reason,
            breakdown_json=json.dumps([b.model_dump() for b in sr.breakdown]),
            gaps_json=json.dumps([g.model_dump() for g in sr.gaps]),
            eligibility=sr.eligibility.value,
            eligibility_label=sr.eligibility_label,
            deadline=j.deadline,
            deadline_note=j.deadline_note,
            posted_at=j.posted_at,
            stipend=stipend,
            source_url=str(j.source_url) if j.source_url else None,
            source_label=j.source_label,
            jd_text=j.jd_text,
            is_pasted=False,
            is_demo=False,
        )
        db.add(row)
        added += 1

    updated = 0
    if profile is not None and unscored_db_jobs:
        settings = get_settings()
        db_scores = [scorer.score(db_job, profile) for db_job in unscored_db_jobs]
        explain_indices = [
            idx
            for idx, sr in enumerate(db_scores)
            if sr.score >= settings.groq_explain_min_score
        ][: settings.groq_max_explain_per_run]
        analyses_by_idx: dict[int, LLMJobAnalysis | None] = {}
        if explain_indices:
            batch_items = [
                ExplainItem(
                    company=unscored_db_jobs[i].company,
                    title=unscored_db_jobs[i].title,
                    location=unscored_db_jobs[i].location,
                    jd_text=unscored_db_jobs[i].jd_text or "",
                    score_result=db_scores[i],
                )
                for i in explain_indices
            ]
            batch_out = await explainer.explain_batch(
                batch_items,
                profile,
                feedback_examples=state.get("feedback_examples"),
            )
            for idx, analysis in zip(explain_indices, batch_out, strict=False):
                analyses_by_idx[idx] = analysis

        for idx, (db_job, sr) in enumerate(zip(unscored_db_jobs, db_scores, strict=False)):
            analysis = analyses_by_idx.get(idx)
            db_job.score = sr.score
            db_job.card_reason = (
                analysis.fit_summary if analysis and analysis.fit_summary else sr.card_reason
            )
            if (
                not db_job.stipend
                and analysis
                and analysis.salary_or_stipend
                and analysis.salary_or_stipend.lower() not in ("not mentioned", "none", "n/a")
            ):
                db_job.stipend = analysis.salary_or_stipend[:255]
            db_job.breakdown_json = json.dumps([b.model_dump() for b in sr.breakdown])
            db_job.gaps_json = json.dumps([g.model_dump() for g in sr.gaps])
            db_job.eligibility = sr.eligibility.value
            db_job.eligibility_label = sr.eligibility_label
            updated += 1

    await db.flush()
    return {"added": added, "updated": updated}


def _route_after_profile(state: PipelineState) -> str:
    return "collect" if state.get("profile") is not None else END


def build_pipeline_graph():
    """Compile and return the LangGraph StateGraph for the job pipeline."""
    graph = StateGraph(PipelineState)
    graph.add_node("load_profile", load_profile_node)
    graph.add_node("collect", collect_node)
    graph.add_node("dedup", dedup_node)
    graph.add_node("score", score_node)
    graph.add_node("explain", explain_node)
    graph.add_node("persist", persist_node)

    graph.set_entry_point("load_profile")
    graph.add_conditional_edges(
        "load_profile",
        _route_after_profile,
        {"collect": "collect", END: END},
    )
    graph.add_edge("collect", "dedup")
    graph.add_edge("dedup", "score")
    graph.add_edge("score", "explain")
    graph.add_edge("explain", "persist")
    graph.add_edge("persist", END)

    return graph.compile()
