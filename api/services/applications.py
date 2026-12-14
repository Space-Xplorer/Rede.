"""Application service — pipeline tracking logic."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from api.models.application import Application
from api.schemas.application import ApplicationCreate, ApplicationUpdate


async def get_application_by_job(db: AsyncSession, job_id: int) -> Application | None:
    result = await db.execute(
        select(Application)
        .where(Application.job_id == job_id)
        .options(selectinload(Application.job))
    )
    return result.scalar_one_or_none()


async def list_applications(db: AsyncSession) -> list[Application]:
    result = await db.execute(
        select(Application)
        .join(Application.job)
        .options(selectinload(Application.job))
        .order_by(Application.updated_at.desc())
    )
    return list(result.scalars().all())


async def upsert_application(
    db: AsyncSession, data: ApplicationCreate
) -> Application:
    """Create or update. Each job has at most one application row."""
    existing = await get_application_by_job(db, data.job_id)
    if existing:
        existing.status = data.status.value
        if data.follow_up_date is not None:
            existing.follow_up_date = data.follow_up_date
        if data.note is not None:
            existing.note = data.note
        if data.rating_stars is not None:
            existing.rating_stars = data.rating_stars
        if data.rating_reason is not None:
            existing.rating_reason = data.rating_reason
        return existing

    app = Application(
        job_id=data.job_id,
        status=data.status.value,
        follow_up_date=data.follow_up_date,
        note=data.note,
        rating_stars=data.rating_stars,
        rating_reason=data.rating_reason,
    )
    db.add(app)
    await db.flush()
    return app


async def update_application(
    db: AsyncSession, application_id: int, data: ApplicationUpdate
) -> Application | None:
    app = await db.get(Application, application_id)
    if not app:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(app, field, value)
    return app


async def delete_application(db: AsyncSession, application_id: int) -> bool:
    app = await db.get(Application, application_id)
    if not app:
        return False
    await db.delete(app)
    await db.flush()
    return True
