"""Jobs router — CRUD for opportunities."""
from fastapi import APIRouter, Depends, HTTPException, Query

from api.database import AsyncSession, get_db
from api.schemas.job import JobCreate, JobListItem, JobResponse, JobUpdate
from api.services import jobs as job_service

router = APIRouter()


@router.get("", response_model=list[JobListItem], summary="List all jobs")
async def list_jobs(
    family: str | None = Query(None, description="Filter by family: SWE, AI, Other"),
    include_demo: bool = Query(False, description="Include demo/seed rows"),
    db: AsyncSession = Depends(get_db),
):
    """
    Return jobs sorted by score descending.
    Unscored jobs sink to the bottom.
    Demo rows are excluded by default.
    """
    return await job_service.list_jobs(db, family=family, include_demo=include_demo)


@router.get("/{job_id}", response_model=JobResponse, summary="Get a single job")
async def get_job(job_id: int, db: AsyncSession = Depends(get_db)):
    job = await job_service.get_job(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.post("", response_model=JobResponse, status_code=201, summary="Paste / create a job")
async def create_job(data: JobCreate, db: AsyncSession = Depends(get_db)):
    """
    Save a pasted or manually entered job.
    source_url is stored and displayed; it is never fetched automatically.
    The row is marked needs-checking by default.
    """
    return await job_service.create_job(db, data)


@router.patch("/{job_id}", response_model=JobResponse, summary="Update a job")
async def update_job(
    job_id: int, data: JobUpdate, db: AsyncSession = Depends(get_db)
):
    job = await job_service.update_job(db, job_id, data)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.delete("/{job_id}", status_code=204, summary="Delete a job")
async def delete_job(job_id: int, db: AsyncSession = Depends(get_db)):
    deleted = await job_service.delete_job(db, job_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Job not found")
