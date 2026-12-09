"""
Rede. API — application factory.

Startup order:
  1. Create tables (dev convenience; Alembic handles migrations in production)
  2. Mount static frontend files
  3. Register API routers
  4. Mount MCP server (fastapi-mcp auto-converts routes to agent tools)
"""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from api.config import get_settings
from api.database import Base, engine
from api.routers import applications, jobs, tasks

logger = logging.getLogger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup and shutdown logic."""
    # Create all tables (safe to run on every start — no-ops if tables exist)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables verified.")
    yield
    await engine.dispose()
    logger.info("Database engine disposed.")


def create_app() -> FastAPI:
    app = FastAPI(
        title="Rede.",
        description=(
            "Personal career workspace API for Rede. "
            "All routes are also exposed as MCP tools for AI agent access."
        ),
        version="0.1.0",
        lifespan=lifespan,
        # Disable docs in production if needed
        docs_url="/api/docs" if settings.is_development else None,
        redoc_url="/api/redoc" if settings.is_development else None,
    )

    # ── CORS ──────────────────────────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ── API routers ───────────────────────────────────────────────────────────
    app.include_router(jobs.router, prefix="/api/jobs", tags=["jobs"])
    app.include_router(applications.router, prefix="/api/applications", tags=["applications"])
    app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])

    # ── MCP — expose all API routes as agent tools ────────────────────────────
    if settings.mcp_enabled:
        try:
            from fastapi_mcp import FastApiMCP  # type: ignore

            mcp = FastApiMCP(app)
            mcp.mount_http()  # exposes all API routes as MCP tools at /mcp
            logger.info("MCP server mounted at /mcp")
        except ImportError:
            logger.warning("fastapi-mcp not installed; MCP endpoint not available.")

    # ── Static frontend ───────────────────────────────────────────────────────
    # Serve the built React app from web/dist in production.
    # In development, Vite dev server runs separately on port 5173.
    dist_path = Path(__file__).parent.parent / "web" / "dist"
    if dist_path.exists():
        app.mount("/", StaticFiles(directory=str(dist_path), html=True), name="frontend")
        logger.info("Serving frontend from web/dist")

    return app


app = create_app()
