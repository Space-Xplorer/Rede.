"""
Database engine, session factory, and base model.

Uses async SQLAlchemy 2.x throughout.
SQLite in development, Postgres-compatible in production (swap DATABASE_URL).
"""
from collections.abc import AsyncGenerator
from pathlib import Path

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from api.config import get_settings


def _make_engine():
    settings = get_settings()

    # Ensure the data/ directory exists when using SQLite
    if settings.is_sqlite:
        db_path = settings.database_url.replace("sqlite+aiosqlite:///", "")
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)

    connect_args = {}
    if settings.is_sqlite:
        # Allow SQLite to be used across threads (FastAPI runs tasks in a thread pool)
        connect_args["check_same_thread"] = False

    return create_async_engine(
        settings.database_url,
        echo=settings.is_development,
        connect_args=connect_args,
    )


engine = _make_engine()

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    """All ORM models inherit from this."""
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields a database session per request."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
