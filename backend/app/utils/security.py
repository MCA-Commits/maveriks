"""Password hashing and JWT helpers."""
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi.concurrency import run_in_threadpool

from ..config import settings


async def hash_password(password: str) -> bytes:
    return await run_in_threadpool(bcrypt.hashpw, password.encode(), bcrypt.gensalt())


async def check_password(password: str, hashed: bytes) -> bool:
    return await run_in_threadpool(bcrypt.checkpw, password.encode(), hashed)


def make_token(user_id: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=settings.jwt_hours)
    return jwt.encode({"sub": user_id, "exp": exp}, settings.jwt_secret, algorithm="HS256")


def decode_token(token: str) -> str:
    """Return the user id stored in the token. Raises jwt.PyJWTError if invalid/expired."""
    return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])["sub"]
