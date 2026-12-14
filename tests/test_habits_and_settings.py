"""Tests for Habits CRUD + streak-withheld logic and Settings/Sources/Export endpoints."""
from datetime import date

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_habits_crud_and_paused_streak_withheld(client: AsyncClient):
    create_resp = await client.post("/api/habits", json={"title": "Solve 2 DSA problems"})
    assert create_resp.status_code == 201
    habit = create_resp.json()
    habit_id = habit["id"]
    today_iso = date.today().isoformat()

    # Mark today done -> streak >= 1, not withheld
    done_resp = await client.put(
        f"/api/habits/{habit_id}/log",
        json={"date": today_iso, "status": "done"},
    )
    assert done_resp.status_code == 200
    assert done_resp.json()["streak"] == 1
    assert done_resp.json()["streak_withheld"] is False

    # Mark today paused -> streak is withheld (None)
    paused_resp = await client.put(
        f"/api/habits/{habit_id}/log",
        json={"date": today_iso, "status": "paused"},
    )
    assert paused_resp.status_code == 200
    assert paused_resp.json()["streak_withheld"] is True
    assert paused_resp.json()["streak"] is None

    del_resp = await client.delete(f"/api/habits/{habit_id}")
    assert del_resp.status_code == 204


@pytest.mark.asyncio
async def test_settings_status_sources_and_export(client: AsyncClient):
    status_resp = await client.get("/api/settings/status")
    assert status_resp.status_code == 200
    assert "jobs_count" in status_resp.json()

    sources_resp = await client.get("/api/settings/sources")
    assert sources_resp.status_code == 200
    assert "max_jobs_per_board" in sources_resp.json()

    export_resp = await client.get("/api/settings/export")
    assert export_resp.status_code == 200
    body = export_resp.json()
    assert "jobs" in body and "applications" in body and "tasks" in body

    clear_resp = await client.post("/api/settings/clear-untracked")
    assert clear_resp.status_code == 200
    assert "deleted" in clear_resp.json()
