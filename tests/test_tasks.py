"""Tests for /api/tasks endpoints — slice 3 of milestone 1."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_create_task(client: AsyncClient):
    resp = await client.post(
        "/api/tasks",
        json={"title": "Prep interview notes", "category": "Applications", "today": True},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "Prep interview notes"
    assert data["column"] == "todo"
    assert data["today"] is True


@pytest.mark.asyncio
async def test_move_task_column(client: AsyncClient):
    create_resp = await client.post(
        "/api/tasks", json={"title": "Task to move", "category": "Learning"}
    )
    task_id = create_resp.json()["id"]

    patch_resp = await client.patch(
        f"/api/tasks/{task_id}", json={"column": "doing"}
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["column"] == "doing"


@pytest.mark.asyncio
async def test_task_today_flag(client: AsyncClient):
    # Create one today, one not
    await client.post("/api/tasks", json={"title": "Today task", "today": True, "category": "Admin"})
    await client.post("/api/tasks", json={"title": "Board task", "today": False, "category": "Admin"})

    resp = await client.get("/api/tasks?today_only=true")
    assert resp.status_code == 200
    titles = [t["title"] for t in resp.json()]
    assert "Today task" in titles
    assert "Board task" not in titles


@pytest.mark.asyncio
async def test_task_title_required(client: AsyncClient):
    resp = await client.post("/api/tasks", json={"category": "Admin"})
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_delete_task(client: AsyncClient):
    create_resp = await client.post(
        "/api/tasks", json={"title": "Delete me", "category": "Admin"}
    )
    task_id = create_resp.json()["id"]
    del_resp = await client.delete(f"/api/tasks/{task_id}")
    assert del_resp.status_code == 204
    get_resp = await client.get(f"/api/tasks/{task_id}")
    assert get_resp.status_code == 404


@pytest.mark.asyncio
async def test_task_linked_to_job(client: AsyncClient):
    # Create a job first
    job_resp = await client.post(
        "/api/jobs", json={"company": "Link Co", "title": "Intern"}
    )
    job_id = job_resp.json()["id"]

    task_resp = await client.post(
        "/api/tasks",
        json={"title": "Prep for Link Co", "category": "Applications", "job_id": job_id},
    )
    assert task_resp.status_code == 201
    assert task_resp.json()["job_id"] == job_id
