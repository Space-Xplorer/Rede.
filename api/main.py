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

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api.config import get_settings
from api.database import Base, engine
from api.rate_limit import rate_limit_middleware
from api.routers import agent, applications, habits, jobs, news, pipeline, profile, tasks
from api.routers import settings as settings_router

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

    # ── Rate limiting ─────────────────────────────────────────────────────────
    app.middleware("http")(rate_limit_middleware)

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
    app.include_router(pipeline.router, prefix="/api/pipeline", tags=["pipeline"])
    app.include_router(agent.router, prefix="/api/agent", tags=["agent"])
    app.include_router(profile.router, prefix="/api/profile", tags=["profile"])
    app.include_router(news.router, prefix="/api/news", tags=["news"])
    app.include_router(habits.router, prefix="/api/habits", tags=["habits"])
    app.include_router(settings_router.router, prefix="/api/settings", tags=["settings"])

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
        assets_dir = dist_path / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        async def spa_fallback(full_path: str):
            # Never hijack API or MCP routes
            if full_path.startswith(("api/", "mcp")):
                raise HTTPException(status_code=404, detail="Not found")
            dist_root = dist_path.resolve()
            candidate = (dist_path / full_path).resolve()
            if full_path and candidate.is_relative_to(dist_root) and candidate.is_file():
                return FileResponse(candidate)
            return FileResponse(dist_root / "index.html")

        logger.info("Serving frontend from web/dist")

    return app


app = create_app()
