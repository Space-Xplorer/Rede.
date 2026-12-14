"""News router — 10 curated CS, AI & Science articles from DEV Community and Substack/arXiv."""
from fastapi import APIRouter
from pydantic import BaseModel

from collectors.news import NewsCollector, NewsItem

router = APIRouter()


class NewsResponse(BaseModel):
    items: list[NewsItem]
    cached: bool = False


@router.get("", response_model=NewsResponse, summary="Get up to 10 cached CS/Science news picks")
async def get_news():
    collector = NewsCollector(limit=10)
    cached = collector.load_cached()
    return NewsResponse(items=cached, cached=bool(cached))


@router.post("/refresh", response_model=NewsResponse, summary="Fetch 10 fresh relevant CS/Science articles")
async def refresh_news():
    collector = NewsCollector(limit=10)
    items = await collector.refresh()
    return NewsResponse(items=items, cached=False)
