"""Profile router — read and update editable profile.yaml context for scorer & LLM."""
from pathlib import Path

import yaml
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from api.profile import (
    ProfileConfig,
    ProfileValidationError,
    _profile_path,
    get_profile,
    load_profile,
)

router = APIRouter()


class ProfilePayload(BaseModel):
    profile: ProfileConfig
    source_file: str
    is_example: bool = False


@router.get("", response_model=ProfilePayload, summary="Get validated profile configuration")
async def read_profile():
    target = _profile_path()
    is_example = False
    if not target.exists():
        example = Path(__file__).parent.parent.parent / "profile.example.yaml"
        if example.exists():
            target = example
            is_example = True
        else:
            raise HTTPException(status_code=404, detail="profile.yaml not found")

    try:
        profile = load_profile(target)
    except ProfileValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return ProfilePayload(
        profile=profile,
        source_file=target.name,
        is_example=is_example,
    )


@router.put("", response_model=ProfilePayload, summary="Validate and save profile.yaml")
async def update_profile(profile: ProfileConfig):
    target = _profile_path()
    data = profile.model_dump(mode="json")
    target.write_text(
        yaml.safe_dump(data, sort_keys=False, allow_unicode=True),
        encoding="utf-8",
    )
    get_profile.cache_clear()
    return ProfilePayload(
        profile=profile,
        source_file=target.name,
        is_example=False,
    )
