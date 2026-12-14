"""Tests for batched JobExplainer (Slice D) — bundling, caching, and no-key behavior."""
import json
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from api.models.job import JobFamily, JobLevel
from api.profile import load_profile
from api.schemas.job import JobCreate
from llm.explainer import ExplainItem, JobExplainer
from scorer.base import BaseScorer

FIXTURE_PROFILE = Path(__file__).parent / "fixtures" / "profile_valid.yaml"


def _sample_inputs():
    profile = load_profile(FIXTURE_PROFILE)
    job = JobCreate(
        company="Acme AI",
        title="AI Engineering Intern",
        family=JobFamily.ai,
        level=JobLevel.intern,
        jd_text="Build Python and FastAPI services for LLM evaluation.",
    )
    score_result = BaseScorer().score(job, profile)
    return profile, job, score_result


@pytest.mark.asyncio
async def test_explainer_returns_none_without_api_key(tmp_path: Path):
    profile, job, score_result = _sample_inputs()
    explainer = JobExplainer(api_key="", cache_path=tmp_path / "cache.json")
    out = await explainer.explain(
        company=job.company,
        title=job.title,
        jd_text=job.jd_text or "",
        score_result=score_result,
        profile=profile,
    )
    assert out is None


@pytest.mark.asyncio
async def test_explainer_bundles_batch_and_caches_by_jd_hash(tmp_path: Path):
    profile, job, score_result = _sample_inputs()
    job2 = JobCreate(
        company="Beta Labs",
        title="Backend Intern",
        family=JobFamily.swe,
        level=JobLevel.intern,
        jd_text="Build React and PostgreSQL APIs.",
    )
    score2 = BaseScorer().score(job2, profile)

    mock_create = AsyncMock(
        return_value=SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(
                        content=json.dumps(
                            {
                                "explanations": {
                                    "0": "Strong Python & AI fit.",
                                    "1": "Good React & backend fit.",
                                }
                            }
                        )
                    )
                )
            ]
        )
    )
    mock_client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=mock_create)))

    explainer = JobExplainer(
        api_key="test-key",
        batch_size=10,
        cache_path=tmp_path / "cache.json",
        client=mock_client,  # type: ignore[arg-type]
    )

    items = [
        ExplainItem(
            company=job.company,
            title=job.title,
            location=job.location,
            jd_text=job.jd_text or "",
            score_result=score_result,
        ),
        ExplainItem(
            company=job2.company,
            title=job2.title,
            location=job2.location,
            jd_text=job2.jd_text or "",
            score_result=score2,
        ),
    ]
    first = await explainer.explain_batch(items, profile)
    second = await explainer.explain_batch(items, profile)

    assert first[0] is not None and first[0].fit_summary == "Strong Python & AI fit."
    assert first[1] is not None and first[1].fit_summary == "Good React & backend fit."
    assert second == first
    # Two jobs bundled into ONE API call; second run hits SHA-256 cache (0 extra calls)
    assert mock_create.await_count == 1
