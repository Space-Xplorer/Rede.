"""Tests for AdzunaCollector (Slice B) — mocked HTTP, dedup, and failure isolation."""
from unittest.mock import AsyncMock, patch

import pytest

from api.models.job import EligibilityState, JobFamily, JobLevel
from collectors.adzuna import AdzunaCollector


def _sample_adzuna_payload():
    return {
        "results": [
            {
                "title": "AI / ML Engineering Intern",
                "company": {"display_name": "Acme Labs"},
                "location": {"display_name": "Bengaluru, India"},
                "description": "Build LLM and Python pipelines for internal tools.",
                "redirect_url": "https://adzuna.example/jobs/1",
                "salary_min": 25000,
                "salary_max": 35000,
            },
            {
                "title": "AI / ML Engineering Intern",
                "company": {"display_name": "Acme Labs"},
                "location": {"display_name": "Bengaluru, India"},
                "description": "Duplicate URL listing.",
                "redirect_url": "https://adzuna.example/jobs/1",
            },
            {
                "title": "Senior Backend Engineer",
                "company": {"display_name": "BigCo"},
                "location": {"display_name": "Hyderabad, India"},
                "description": "5+ years experience in distributed systems.",
                "redirect_url": "https://adzuna.example/jobs/2",
            },
            {
                # Missing company -> should be skipped cleanly
                "title": "Incomplete Listing",
                "company": {},
            },
        ]
    }


@pytest.mark.asyncio
async def test_adzuna_skips_when_credentials_missing():
    collector = AdzunaCollector({"app_id": "", "app_key": ""})
    jobs = await collector.fetch()
    assert jobs == []


@pytest.mark.asyncio
async def test_adzuna_normalises_and_deduplicates():
    collector = AdzunaCollector(
        {
            "app_id": "test-id",
            "app_key": "test-key",
            "queries": ["ai intern"],
            "max_pages": 1,
        }
    )
    with patch.object(collector, "_get", new=AsyncMock(return_value=_sample_adzuna_payload())):
        jobs = await collector.fetch()

    assert len(jobs) == 2
    first, second = jobs[0], jobs[1]

    assert first.company == "Acme Labs"
    assert first.family == JobFamily.ai
    assert first.level == JobLevel.intern
    assert first.source_label == "Adzuna"
    assert first.eligibility == EligibilityState.needs_checking
    assert first.stipend == "₹25,000 – ₹35,000"

    assert second.company == "BigCo"
    assert second.level == JobLevel.senior
    assert second.family == JobFamily.swe


@pytest.mark.asyncio
async def test_adzuna_failure_isolation_returns_empty_list():
    collector = AdzunaCollector(
        {
            "app_id": "test-id",
            "app_key": "test-key",
            "queries": ["software intern"],
            "max_pages": 1,
        }
    )
    with patch.object(collector, "_get", new=AsyncMock(side_effect=RuntimeError("network down"))):
        jobs = await collector.safe_fetch()

    assert jobs == []
