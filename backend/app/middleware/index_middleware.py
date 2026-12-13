"""Makes sure MongoDB indexes exist before the first real request is handled."""
from fastapi import FastAPI, Request
from pymongo.errors import PyMongoError

from ..config.database import db


def register_index_middleware(app: FastAPI) -> None:
    @app.middleware("http")
    async def make_indexes(request: Request, call_next):
        if not request.url.path.startswith("/api/health"):
            try:
                await db.ensure_indexes()
            except PyMongoError:
                pass  # the request itself will report the database problem
        return await call_next(request)
