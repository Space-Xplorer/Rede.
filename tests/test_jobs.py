"""Tests for the /api/jobs endpoints — slice 1 of milestone 1."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_list_jobs_empty(client: AsyncClient):
    response = await client.get("/api/jobs")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio
async def test_create_job_minimal(client: AsyncClient):
    payload = {
        "company": "Test Corp",
        "title": "Software Intern",
        "jd_text": "Some description",
        "source_url": "https://example.com/jobs/123",
    }
    response = await client.post("/api/jobs", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["company"] == "Test Corp"
    assert data["title"] == "Software Intern"
    assert data["source_url"] == "https://example.com/jobs/123"
    assert data["eligibility"] == "needs-checking"
    assert data["is_pasted"] is True
    assert data["score"] is None
    return data["id"]


@pytest.mark.asyncio
async def test_create_job_missing_required_fields(client: AsyncClient):
    response = await client.post("/api/jobs", json={"title": "No company"})
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_get_job(client: AsyncClient):
    # Create first
    create_resp = await client.post(
        "/api/jobs",
        json={"company": "Acme", "title": "Backend Intern", "jd_text": "text"},
    )
    job_id = create_resp.json()["id"]

    response = await client.get(f"/api/jobs/{job_id}")
    assert response.status_code == 200
    assert response.json()["id"] == job_id


@pytest.mark.asyncio
async def test_get_job_not_found(client: AsyncClient):
    response = await client.get("/api/jobs/99999")
    assert response.status_code == 404


@pytest.mark.asyncio
async def test_update_job(client: AsyncClient):
    create_resp = await client.post(
        "/api/jobs",
        json={"company": "Old Name", "title": "Intern"},
    )
    job_id = create_resp.json()["id"]

    patch_resp = await client.patch(
        f"/api/jobs/{job_id}", json={"company": "New Name"}
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["company"] == "New Name"


@pytest.mark.asyncio
async def test_delete_job(client: AsyncClient):
    create_resp = await client.post(
        "/api/jobs", json={"company": "Del Corp", "title": "Intern"}
    )
    job_id = create_resp.json()["id"]

    del_resp = await client.delete(f"/api/jobs/{job_id}")
    assert del_resp.status_code == 204

    get_resp = await client.get(f"/api/jobs/{job_id}")
    assert get_resp.status_code == 404


@pytest.mark.asyncio
async def test_invalid_deadline_format(client: AsyncClient):
    response = await client.post(
        "/api/jobs",
        json={"company": "X", "title": "Y", "deadline": "15-01-2027"},
    )
    assert response.status_code == 422
