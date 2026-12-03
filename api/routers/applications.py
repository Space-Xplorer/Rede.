"""Applications router — pipeline tracking."""
from fastapi import APIRouter, Depends, HTTPException

from api.database import AsyncSession, get_db
from api.schemas.application import ApplicationCreate, ApplicationResponse, ApplicationUpdate
from api.services import applications as app_service

router = APIRouter()


@router.get("", response_model=list[ApplicationResponse], summary="List all tracked applications")
async def list_applications(db: AsyncSession = Depends(get_db)):
    return await app_service.list_applications(db)


@router.get("/job/{job_id}", response_model=ApplicationResponse, summary="Get application for a job")
async def get_application_by_job(job_id: int, db: AsyncSession = Depends(get_db)):
    app = await app_service.get_application_by_job(db, job_id)
    if not app:
        raise HTTPException(status_code=404, detail="No application for that job")
    return app


@router.post(
    "",
    response_model=ApplicationResponse,
    status_code=201,
    summary="Track a job (create or update)",
)
async def upsert_application(data: ApplicationCreate, db: AsyncSession = Depends(get_db)):
    """
    If the job is already tracked, updates status/note/follow_up_date.
    If not tracked, creates a new row (defaults to Saved).
    Nothing is submitted to an employer.
    """
    return await app_service.upsert_application(db, data)


@router.patch(
    "/{application_id}",
    response_model=ApplicationResponse,
    summary="Update application stage or notes",
)
async def update_application(
    application_id: int,
    data: ApplicationUpdate,
    db: AsyncSession = Depends(get_db),
):
    app = await app_service.update_application(db, application_id, data)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.delete("/{application_id}", status_code=204, summary="Remove from pipeline")
async def delete_application(application_id: int, db: AsyncSession = Depends(get_db)):
    """Removes the tracking row. The job stays in Opportunities."""
    deleted = await app_service.delete_application(db, application_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Application not found")
