from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Response
from pymongo.errors import DuplicateKeyError

from ..auth import check_password, current_user, hash_password, is_admin, make_token, require_college_email
from ..config import settings
from ..db import db
from ..schemas import LoginIn, RegisterIn
from ..serializers import user_out

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _session(response: Response, user: dict):
    response.set_cookie(
        "session", make_token(str(user["_id"])),
        httponly=True, samesite="lax", secure=settings.cookie_secure,
        max_age=settings.jwt_hours * 3600,
    )
    return {**user_out(user), "email": user["email"], "is_admin": is_admin(user)}


@router.post("/register", status_code=201)
async def register(body: RegisterIn, response: Response):
    email = require_college_email(body.email)
    user = {
        "email": email,
        "name": body.name.strip(),
        "department": (body.department or "").strip() or None,
        "password_hash": await hash_password(body.password),
        "created_at": datetime.utcnow(),
    }
    try:
        user["_id"] = (await db.users.insert_one(user)).inserted_id
    except DuplicateKeyError:
        raise HTTPException(409, "This email is already registered. Sign in instead.")
    return _session(response, user)


@router.post("/login")
async def login(body: LoginIn, response: Response):
    user = await db.users.find_one({"email": body.email.strip().lower()})
    if not user or not await check_password(body.password, user["password_hash"]):
        raise HTTPException(401, "Incorrect email or password.")
    return _session(response, user)


@router.get("/me")
async def me(user=Depends(current_user)):
    return {**user_out(user), "email": user["email"], "is_admin": is_admin(user)}


@router.post("/logout", status_code=204)
async def logout(response: Response):
    response.delete_cookie("session")
