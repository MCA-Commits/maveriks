from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from bson import ObjectId
from fastapi import Cookie, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool

from .config import settings
from .db import db


def require_college_email(email: str) -> str:
    email = email.strip().lower()
    if not email.endswith("@" + settings.allowed_domain.lower()):
        raise HTTPException(403, f"Only @{settings.allowed_domain} email addresses can register.")
    return email


async def hash_password(password: str) -> bytes:
    return await run_in_threadpool(bcrypt.hashpw, password.encode(), bcrypt.gensalt())


async def check_password(password: str, hashed: bytes) -> bool:
    return await run_in_threadpool(bcrypt.checkpw, password.encode(), hashed)


def make_token(user_id: str) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=settings.jwt_hours)
    return jwt.encode({"sub": user_id, "exp": exp}, settings.jwt_secret, algorithm="HS256")


async def current_user(session: str | None = Cookie(default=None)) -> dict:
    if not session:
        raise HTTPException(401, "Sign in to continue.")
    try:
        uid = jwt.decode(session, settings.jwt_secret, algorithms=["HS256"])["sub"]
    except jwt.PyJWTError:
        raise HTTPException(401, "Session expired. Sign in again.")
    user = await db.users.find_one({"_id": ObjectId(uid)})
    if not user:
        raise HTTPException(401, "Account not found.")
    return user


def is_admin(user: dict) -> bool:
    admins = {e.strip().lower() for e in settings.admin_emails.split(",") if e.strip()}
    return user["email"].lower() in admins


async def require_admin(user: dict = Depends(current_user)) -> dict:
    if not is_admin(user):
        raise HTTPException(403, "Admins only.")
    return user
