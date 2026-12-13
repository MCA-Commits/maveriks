"""MongoDB connection (Motor) with lazy, per-event-loop client creation."""
import asyncio
import time

import certifi
from motor.motor_asyncio import AsyncIOMotorClient

from .settings import settings


class _Db:
    """Creates the Motor client lazily inside the running event loop, so it also works on
    serverless platforms (Vercel) where the loop can change between cold starts."""

    _loop = None
    _client = None
    _db = None
    _indexed = False
    _index_fail = 0.0

    def _get(self):
        loop = asyncio.get_running_loop()
        if self._db is None or self._loop is not loop:
            if self._client is not None:
                self._client.close()
            kw = {"tlsCAFile": certifi.where()} if settings.mongo_uri.startswith("mongodb+srv://") else {}
            self._client = AsyncIOMotorClient(
                settings.mongo_uri, maxPoolSize=settings.mongo_max_pool,
                serverSelectionTimeoutMS=5000, appname="kec-leetblog", **kw)
            self._db = self._client[settings.mongo_db]
            self._loop = loop
        return self._db

    def __getattr__(self, name):  # db.users, db.posts, db.command(...)
        if name.startswith("_"):
            raise AttributeError(name)
        return getattr(self._get(), name)

    async def ensure_indexes(self):
        """Idempotent. Runs once per process; after a failure it waits 30s before retrying."""
        if self._indexed or time.time() - self._index_fail < 30:
            return
        d = self._get()
        try:
            await d.users.create_index("email", unique=True)
            await d.posts.create_index([("created_at", -1)])
            await d.posts.create_index([("user_id", 1), ("day", 1)])
            await d.comments.create_index([("post_id", 1), ("created_at", 1)])
            await d.reports.create_index([("reporter_id", 1), ("target_id", 1)], unique=True)
            await d.reports.create_index([("status", 1), ("created_at", -1)])
            self._indexed = True
        except Exception:
            self._index_fail = time.time()
            raise


db = _Db()
