"""Job service — business logic for creating, reading, and updating jobs."""

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.application import Application
from api.models.job import Job
from api.models.task import Task
from api.schemas.job import JobCreate, JobUpdate
from collectors.normalise import extract_salary


async def list_jobs(
    db: AsyncSession,
    *,
    include_demo: bool = False,
    family: str | None = None,
) -> list[Job]:
    stmt = select(Job)
    if not include_demo:
        stmt = stmt.where(Job.is_demo == False)  # noqa: E712
    if family:
        stmt = stmt.where(Job.family == family)
    stmt = stmt.order_by(Job.score.desc().nulls_last(), Job.created_at.desc())
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def get_job(db: AsyncSession, job_id: int) -> Job | None:
    return await db.get(Job, job_id)


async def create_job(db: AsyncSession, data: JobCreate) -> Job:
    job = Job(
        company=data.company,
        title=data.title,
        location=data.location,
        season=data.season,
        family=data.family.value,
        level=data.level.value,
        level_label=data.level_label,
        source_url=str(data.source_url) if data.source_url else None,
        source_label=data.source_label,
        jd_text=data.jd_text,
        deadline=data.deadline,
        deadline_note=data.deadline_note,
        posted_at=data.posted_at,
        stipend=data.stipend or extract_salary(data.jd_text),
        eligibility=data.eligibility.value,
        eligibility_label=data.eligibility_label,
        is_pasted=True,
    )
    db.add(job)
    await db.flush()  # get the id before commit
    return job


async def update_job(db: AsyncSession, job_id: int, data: JobUpdate) -> Job | None:
    job = await get_job(db, job_id)
    if not job:
        return None
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(job, field, value)
    return job


async def delete_job(db: AsyncSession, job_id: int) -> bool:
    job = await get_job(db, job_id)
    if not job:
        return False
    await db.delete(job)
    await db.flush()
    return True


async def delete_untracked_fetched_jobs(db: AsyncSession) -> int:
    """
    Delete untracked fetched jobs (is_pasted=False, is_demo=False) that are not
    referenced by any Application or Task. Returns the deleted row count.
    """
    protected_app_ids = select(Application.job_id)
    protected_task_ids = select(Task.job_id).where(Task.job_id.is_not(None))
    res = await db.execute(
        delete(Job).where(
            Job.is_pasted == False,  # noqa: E712
            Job.is_demo == False,  # noqa: E712
            Job.id.not_in(protected_app_ids),
            Job.id.not_in(protected_task_ids),
        )
    )
    await db.flush()
    return int(getattr(res, "rowcount", 0) or 0)
