from fastapi import APIRouter, Depends

from ..controllers import stats_controller
from ..middleware.auth_middleware import current_user

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/me")
async def my_stats(user=Depends(current_user)):
    return await stats_controller.my_stats(user)


@router.get("/leaderboard")
async def leaderboard(user=Depends(current_user)):
    return await stats_controller.leaderboard()


@router.get("/tags")
async def popular_tags(user=Depends(current_user)):
    return await stats_controller.popular_tags()
