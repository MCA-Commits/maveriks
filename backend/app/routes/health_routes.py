from fastapi import APIRouter

from ..config import settings
from ..config.database import db

router = APIRouter(prefix="/api/health", tags=["health"])


@router.get("")
async def health():
    return {"ok": True}


@router.get("/db")
async def health_db():
    await db.command("ping")
    return {"ok": True, "database": settings.mongo_db}
