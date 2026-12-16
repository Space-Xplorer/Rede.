"""
In-memory sliding-window rate limiter for Rede. API.

Limits are configured via .env (RATE_LIMIT_ENABLED, RATE_LIMIT_WINDOW_SECONDS,
RATE_LIMIT_GENERAL_RPM, RATE_LIMIT_HEAVY_RPM).
"""
from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import Request
from fastapi.responses import JSONResponse

from api.config import get_settings

HEAVY_PATHS = (
    "/api/pipeline/refresh",
    "/api/news/refresh",
    "/api/agent/plan-day",
)


class SlidingWindowRateLimiter:
    """Thread-safe / single-process async-safe sliding-window counter."""

    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        self._hits.clear()

    def check(self, client_key: str, bucket: str, limit: int, window_seconds: int) -> tuple[bool, int, int]:
        """
        Record a hit and return (allowed, remaining, retry_after_seconds).
        """
        now = time.monotonic()
        cutoff = now - window_seconds
        q = self._hits[(client_key, bucket)]
        while q and q[0] <= cutoff:
            q.popleft()

        if len(q) >= limit:
            retry_after = max(1, int(window_seconds - (now - q[0])) + 1)
            return False, 0, retry_after

        q.append(now)
        remaining = max(0, limit - len(q))
        return True, remaining, 0


rate_limiter = SlidingWindowRateLimiter()


async def rate_limit_middleware(request: Request, call_next):
    settings = get_settings()
    path = request.url.path

    if not settings.rate_limit_enabled or not path.startswith("/api/"):
        return await call_next(request)

    is_heavy = any(path.startswith(hp) for hp in HEAVY_PATHS)
    bucket = "heavy" if is_heavy else "general"
    limit = settings.rate_limit_heavy_rpm if is_heavy else settings.rate_limit_general_rpm
    client_ip = request.client.host if request.client else "127.0.0.1"

    allowed, remaining, retry_after = rate_limiter.check(
        client_ip, bucket, limit, settings.rate_limit_window_seconds
    )
    if not allowed:
        return JSONResponse(
            status_code=429,
            content={
                "detail": (
                    f"Rate limit exceeded ({limit} requests/{settings.rate_limit_window_seconds}s "
                    f"for {bucket} endpoints). Try again in {retry_after}s."
                )
            },
            headers={
                "Retry-After": str(retry_after),
                "X-RateLimit-Limit": str(limit),
                "X-RateLimit-Remaining": "0",
            },
        )

    response = await call_next(request)
    response.headers["X-RateLimit-Limit"] = str(limit)
    response.headers["X-RateLimit-Remaining"] = str(remaining)
    return response
