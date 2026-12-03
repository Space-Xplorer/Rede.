"""Tests for /api/applications endpoints — slice 2 of milestone 1."""
import pytest
from httpx import AsyncClient


async def _make_job(client: AsyncClient) -> int:
    resp = await client.post(
        "/api/jobs", json={"company": "Test Co", "title": "Intern"}
    )
    return resp.json()["id"]


@pytest.mark.asyncio
async def test_track_job(client: AsyncClient):
    job_id = await _make_job(client)
    resp = await client.post(
        "/api/applications", json={"job_id": job_id, "status": "saved"}
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["job_id"] == job_id
    assert data["status"] == "saved"


@pytest.mark.asyncio
async def test_upsert_idempotent(client: AsyncClient):
    job_id = await _make_job(client)
    await client.post("/api/applications", json={"job_id": job_id, "status": "saved"})
    # second call should update, not create a duplicate
    resp = await client.post(
        "/api/applications",
        json={"job_id": job_id, "status": "applied", "note": "sent"},
    )
    assert resp.status_code == 201
    assert resp.json()["status"] == "applied"


@pytest.mark.asyncio
async def test_update_application(client: AsyncClient):
    job_id = await _make_job(client)
    create_resp = await client.post(
        "/api/applications", json={"job_id": job_id, "status": "saved"}
    )
    app_id = create_resp.json()["id"]

    patch_resp = await client.patch(
        f"/api/applications/{app_id}",
        json={"status": "interview", "follow_up_date": "2027-01-15"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "interview"
    assert patch_resp.json()["follow_up_date"] == "2027-01-15"


@pytest.mark.asyncio
async def test_invalid_follow_up_date(client: AsyncClient):
    job_id = await _make_job(client)
    resp = await client.post(
        "/api/applications",
        json={"job_id": job_id, "follow_up_date": "15/01/2027"},
    )
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_remove_from_pipeline(client: AsyncClient):
    job_id = await _make_job(client)
    create_resp = await client.post(
        "/api/applications", json={"job_id": job_id}
    )
    app_id = create_resp.json()["id"]

    del_resp = await client.delete(f"/api/applications/{app_id}")
    assert del_resp.status_code == 204

    get_resp = await client.get(f"/api/applications/job/{job_id}")
    assert get_resp.status_code == 404
