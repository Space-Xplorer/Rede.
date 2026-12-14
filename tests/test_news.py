"""Tests for NewsCollector and /api/news endpoints (capped at 10 relevant CS/Science items)."""
from pathlib import Path
from unittest.mock import patch

import pytest
from httpx import AsyncClient

from collectors.news import NewsCollector, _parse_rss_or_atom

FIXTURE_PROFILE = Path(__file__).parent / "fixtures" / "profile_valid.yaml"


def test_parse_rss_and_atom_feeds():
    rss = """<?xml version="1.0"?>
    <rss version="2.0"><channel>
      <item>
        <title>Understanding LangGraph State Machines</title>
        <link>https://substack.example/langgraph</link>
        <description>&lt;p&gt;Deep dive into Python agents.&lt;/p&gt;</description>
      </item>
    </channel></rss>"""
    items = _parse_rss_or_atom(rss, "Substack")
    assert len(items) == 1
    assert items[0].title == "Understanding LangGraph State Machines"
    assert items[0].summary == "Deep dive into Python agents."


@pytest.mark.asyncio
async def test_news_collector_caps_at_10_and_ranks_by_profile(tmp_path: Path):
    collector = NewsCollector(
        limit=10,
        cache_path=tmp_path / "news_cache.json",
        rss_feeds=[("Substack", "https://substack.example/feed")],
        devto_tags=("ai",),
    )

    devto_items = [
        # 12 articles, should be capped at 10 after ranking
        *(
            [
                {
                    "title": f"Python & LangGraph Tutorial #{i}",
                    "url": f"https://dev.to/ai/{i}",
                    "description": "Building agentic systems with FastAPI.",
                    "tag_list": ["python", "ai"],
                    "reading_time_minutes": 4,
                }
                for i in range(12)
            ]
        )
    ]

    async def fake_devto(client, tag):
        from collectors.news import NewsItem
        return [
            NewsItem(
                title=d["title"],
                url=d["url"],
                source="DEV Community",
                summary=d["description"],
                tags=d["tag_list"],
                reading_time_minutes=d["reading_time_minutes"],
            )
            for d in devto_items
        ]

    async def fake_rss(client, name, url):
        from collectors.news import NewsItem
        return [
            NewsItem(
                title="arXiv CS.AI: Scaling Agentic Workflows",
                url="https://arxiv.org/abs/2601.00001",
                source="arXiv CS.AI",
                summary="Python and LangGraph multi-agent evaluation.",
            )
        ]

    with (
        patch.object(collector, "_fetch_devto", side_effect=fake_devto),
        patch.object(collector, "_fetch_rss", side_effect=fake_rss),
    ):
        items = await collector.refresh(profile_path=FIXTURE_PROFILE)

    assert len(items) == 10
    assert items[0].relevance_score > 20
    assert (tmp_path / "news_cache.json").exists()


@pytest.mark.asyncio
async def test_news_endpoints(client: AsyncClient, tmp_path: Path):
    get_resp = await client.get("/api/news")
    assert get_resp.status_code == 200
    assert "items" in get_resp.json()
