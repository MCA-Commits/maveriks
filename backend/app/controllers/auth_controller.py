"""Business logic for registration, login and session cookies."""
from datetime import datetime

from fastapi import HTTPException, Response
from pymongo.errors import DuplicateKeyError

from ..config import settings
from ..models import user_model
from ..schemas.auth_schema import LoginIn, RegisterIn
from ..utils.permissions import require_college_email
from ..utils.security import check_password, hash_password, make_token
from ..views.user_view import account_out


def _start_session(response: Response, user: dict) -> dict:
    response.set_cookie(
        "session", make_token(str(user["_id"])),
        httponly=True, samesite="lax", secure=settings.cookie_secure,
        max_age=settings.jwt_hours * 3600,
    )
    return account_out(user)


async def register(body: RegisterIn, response: Response) -> dict:
    email = require_college_email(body.email)
    user = {
        "email": email,
        "name": body.name.strip(),
        "department": (body.department or "").strip() or None,
        "password_hash": await hash_password(body.password),
        "created_at": datetime.utcnow(),
    }
    try:
        user["_id"] = await user_model.create(user)
    except DuplicateKeyError:
        raise HTTPException(409, "This email is already registered. Sign in instead.")
    return _start_session(response, user)


async def login(body: LoginIn, response: Response) -> dict:
    user = await user_model.find_by_email(body.email.strip().lower())
    if not user or not await check_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Incorrect email or password.")
    return _start_session(response, user)


def me(user: dict) -> dict:
    return account_out(user)


def logout(response: Response) -> None:
    response.delete_cookie("session")
