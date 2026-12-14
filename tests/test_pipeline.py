"""End-to-end tests for LangGraph pipeline, bounded day-planner agent, and profile API."""
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient

from api.models.job import JobFamily, JobLevel
from api.schemas.job import JobCreate
from collectors.base import BaseCollector
from llm.explainer import JobExplainer

FIXTURE_PROFILE = Path(__file__).parent / "fixtures" / "profile_valid.yaml"


class _StubCollector(BaseCollector):
    name = "stub"

    def __init__(self, items: list[JobCreate]):
        super().__init__({})
        self._items = items

    async def fetch(self) -> list[JobCreate]:
        return self._items


@pytest.mark.asyncio
async def test_langgraph_pipeline_refresh_endpoint(
    client: AsyncClient, monkeypatch, tmp_path: Path
):
    target_yaml = tmp_path / "profile.yaml"
    target_yaml.write_text(FIXTURE_PROFILE.read_text(encoding="utf-8"), encoding="utf-8")
    monkeypatch.setenv("PROFILE_PATH", str(target_yaml))

    stub_items = [
        JobCreate(
            company="GoodAI",
            title="AI Engineering Intern",
            location="Bengaluru",
            family=JobFamily.ai,
            level=JobLevel.intern,
            source_url="https://example.com/jobs/1",
            source_label="Adzuna",
            jd_text="2027 student internship with Python, FastAPI, and React.",
        ),
        JobCreate(
            company="BigCorp",
            title="Senior Principal Engineer",
            location="Bengaluru",
            family=JobFamily.swe,
            level=JobLevel.senior,
            source_url="https://example.com/jobs/2",
            source_label="Adzuna",
            jd_text="6+ years distributed systems experience.",
        ),
    ]

    mock_create = AsyncMock(
        return_value=SimpleNamespace(
            choices=[
                SimpleNamespace(
                    message=SimpleNamespace(
                        content='{"explanations": {"0": "Great intern match."}}'
                    )
                )
            ]
        )
    )
    mock_client = SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=mock_create)))
    explainer = JobExplainer(
        api_key="test-key",
        cache_path=tmp_path / "cache.json",
        client=mock_client,  # type: ignore[arg-type]
    )

    with (
        patch("pipeline.run.build_default_collectors", return_value=[_StubCollector(stub_items)]),
        patch("pipeline.run.JobExplainer", return_value=explainer),
    ):
        first_resp = await client.post("/api/pipeline/refresh")
        assert first_resp.status_code == 200
        first = first_resp.json()
        assert first["fetched"] == 2
        assert first["added"] == 2
        assert first["skipped"] == 0

        # Verify persisted jobs have scores & explanations
        jobs_resp = await client.get("/api/jobs")
        assert jobs_resp.status_code == 200
        jobs = jobs_resp.json()
        assert len(jobs) == 2
        assert jobs[0]["company"] == "GoodAI"
        assert jobs[0]["score"] > jobs[1]["score"]

        # Track the first job (GoodAI) so it becomes permanent
        app_resp = await client.post(
            "/api/applications",
            json={"job_id": jobs[0]["id"], "status": "saved"},
        )
        assert app_resp.status_code == 201

        # Re-running refresh prunes the untracked job (BigCorp), preserves GoodAI,
        # re-adds BigCorp cleanly, and hits SHA-256 cache (0 extra Groq calls)
        second_resp = await client.post("/api/pipeline/refresh")
        assert second_resp.status_code == 200
        second = second_resp.json()
        assert second["pruned"] == 1
        assert second["added"] == 1
        assert second["skipped"] == 1
        assert mock_create.await_count == 1


@pytest.mark.asyncio
async def test_profile_and_agent_endpoints(client: AsyncClient, monkeypatch, tmp_path: Path):
    target_yaml = tmp_path / "profile.yaml"
    target_yaml.write_text(FIXTURE_PROFILE.read_text(encoding="utf-8"), encoding="utf-8")
    monkeypatch.setenv("PROFILE_PATH", str(target_yaml))

    get_resp = await client.get("/api/profile")
    assert get_resp.status_code == 200
    payload = get_resp.json()
    assert payload["profile"]["name"] == "Test User"

    payload["profile"]["target"]["domains"].append("Agents")
    put_resp = await client.put("/api/profile", json=payload["profile"])
    assert put_resp.status_code == 200
    assert "Agents" in put_resp.json()["profile"]["target"]["domains"]

    plan_resp = await client.post("/api/agent/plan-day", json={"user_note": "Focus on prep"})
    assert plan_resp.status_code == 200
    assert "Suggested focus" in plan_resp.json()["plan"]
