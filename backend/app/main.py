from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from .config import settings
from .db import db
from .routers import auth, comments, posts, reports, stats

app = FastAPI(title="KEC LeetBlog API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def make_indexes(request: Request, call_next):
    if not request.url.path.startswith("/api/health"):
        try:
            await db.ensure_indexes()
        except PyMongoError:
            pass  # the request itself will report the database problem
    return await call_next(request)


@app.exception_handler(PyMongoError)
async def db_down(_: Request, __: PyMongoError):
    return JSONResponse(status_code=503, content={
        "detail": "The database is unreachable. Check MONGO_URI and the Atlas network access list."})


for r in (auth, posts, comments, stats, reports):
    app.include_router(r.router)


@app.get("/api/health")
async def health():
    return {"ok": True}


@app.get("/api/health/db")
async def health_db():
    await db.command("ping")
    return {"ok": True, "database": settings.mongo_db}
