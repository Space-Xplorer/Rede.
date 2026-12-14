"""Tests for zero-key ATS & Remotive collectors (Greenhouse, Lever, Ashby, Remotive)."""
from unittest.mock import AsyncMock, patch

import pytest

from api.models.job import JobFamily, JobLevel
from collectors.ats import AshbyCollector, GreenhouseCollector, LeverCollector
from collectors.normalise import extract_salary, strip_html
from collectors.remotive import RemotiveCollector


def test_strip_html_unescapes_and_collapses_whitespace():
    raw = "<p>Build <strong>Python</strong> &amp; React&nbsp;apps.</p><ul><li>FastAPI</li></ul>"
    assert strip_html(raw) == "Build Python & React apps.\n\n• FastAPI"


def test_extract_salary_from_jd():
    assert extract_salary("Annual Salary: $320,000 - $405,000 USD") == "$320,000 - $405,000 USD"
    assert extract_salary("Stipend: ₹35,000/month") == "₹35,000/month"


@pytest.mark.asyncio
async def test_greenhouse_collector_normalises_and_filters():
    collector = GreenhouseCollector(
        {
            "boards": [{"token": "acme", "name": "Acme AI"}],
            "title_keywords": ["engineer", "intern"],
        }
    )
    payload = {
        "jobs": [
            {
                "title": "Software Engineering Intern",
                "location": {"name": "Bengaluru, India"},
                "absolute_url": "https://boards.greenhouse.io/acme/jobs/1",
                "content": "<p>Work with Python &amp; FastAPI.</p>",
            },
            {
                "title": "Office Facilities Coordinator",
                "location": {"name": "Bengaluru, India"},
                "absolute_url": "https://boards.greenhouse.io/acme/jobs/2",
                "content": "<p>Manage office supplies.</p>",
            },
        ]
    }
    with patch.object(collector, "_get", new=AsyncMock(return_value=payload)):
        jobs = await collector.fetch()

    assert len(jobs) == 1
    assert jobs[0].company == "Acme AI"
    assert jobs[0].family == JobFamily.swe
    assert jobs[0].level == JobLevel.intern
    assert jobs[0].source_label == "Greenhouse"
    assert jobs[0].jd_text == "Work with Python & FastAPI."


@pytest.mark.asyncio
async def test_lever_collector_normalises_and_isolates_board_failure():
    collector = LeverCollector(
        {
            "boards": [
                {"token": "goodco", "name": "GoodCo"},
                {"token": "badco", "name": "BadCo"},
            ],
            "title_keywords": ["ai", "engineer"],
        }
    )

    async def fake_get(url, params=None, client=None):
        if "badco" in url:
            raise RuntimeError("404 board not found")
        return {
            "results": [
                {
                    "text": "AI Research Intern",
                    "categories": {"location": "Remote"},
                    "hostedUrl": "https://jobs.lever.co/goodco/123",
                    "descriptionPlain": "LLM and PyTorch research.",
                }
            ]
        }

    with patch.object(collector, "_get", side_effect=fake_get):
        jobs = await collector.fetch()

    assert len(jobs) == 1
    assert jobs[0].company == "GoodCo"
    assert jobs[0].family == JobFamily.ai
    assert jobs[0].level == JobLevel.intern
    assert jobs[0].source_label == "Lever"


@pytest.mark.asyncio
async def test_ashby_and_remotive_collectors():
    ashby = AshbyCollector(
        {
            "boards": [{"token": "linear", "name": "Linear"}],
            "title_keywords": ["engineer"],
        }
    )
    ashby_payload = {
        "jobs": [
            {
                "title": "Product Engineer",
                "location": "Remote",
                "jobUrl": "https://jobs.ashbyhq.com/linear/1",
                "descriptionPlain": "TypeScript and React product engineering.",
            }
        ]
    }
    with patch.object(ashby, "_get", new=AsyncMock(return_value=ashby_payload)):
        ashby_jobs = await ashby.fetch()

    assert len(ashby_jobs) == 1
    assert ashby_jobs[0].source_label == "Ashby"
    assert ashby_jobs[0].family == JobFamily.swe

    remotive = RemotiveCollector({"title_keywords": ["python"]})
    remotive_payload = {
        "jobs": [
            {
                "title": "Python Backend Intern",
                "company_name": "RemoteCo",
                "candidate_required_location": "Worldwide",
                "url": "https://remotive.com/remote-jobs/1",
                "description": "<p>FastAPI &amp; PostgreSQL</p>",
                "salary": "$2,000/mo",
            }
        ]
    }
    with patch.object(remotive, "_get", new=AsyncMock(return_value=remotive_payload)):
        remotive_jobs = await remotive.fetch()

    assert len(remotive_jobs) == 1
    assert remotive_jobs[0].source_label == "Remotive"
    assert remotive_jobs[0].stipend == "$2,000/mo"
