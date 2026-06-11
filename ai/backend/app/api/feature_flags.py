from fastapi import APIRouter, Depends, HTTPException, Header
from typing import Dict, Optional
from app.services.feature_flags import feature_flag_service
from app.api.auth import get_current_user
from app.core.config import settings
from pydantic import BaseModel

router = APIRouter(dependencies=[Depends(get_current_user)])


def _require_admin_key(x_api_key: Optional[str]):
    if not settings.ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Flag updates disabled (ADMIN_API_KEY not configured)")
    if x_api_key != settings.ADMIN_API_KEY:
        raise HTTPException(status_code=403, detail="Forbidden")

class FeatureFlagUpdate(BaseModel):
    enabled: bool

@router.get("/", response_model=Dict[str, bool])
async def get_feature_flags():
    return feature_flag_service.get_all_flags()

@router.get("/{flag_name}", response_model=bool)
async def get_feature_flag(flag_name: str):
    return feature_flag_service.is_enabled(flag_name)

@router.get("/{flag_name}/user/{user_id}", response_model=bool)
async def get_feature_flag_for_user(flag_name: str, user_id: str):
    return feature_flag_service.is_enabled_for_user(flag_name, user_id)

@router.post("/{flag_name}", response_model=Dict[str, bool])
async def update_feature_flag(
    flag_name: str,
    update: FeatureFlagUpdate,
    x_api_key: Optional[str] = Header(None),
):
    _require_admin_key(x_api_key)
    feature_flag_service.set_flag(flag_name, update.enabled)
    return {flag_name: update.enabled}
