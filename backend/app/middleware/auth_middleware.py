"""FastAPI dependencies that protect routes: who is calling, and are they an admin?"""
import jwt
from bson import ObjectId
from fastapi import Cookie, Depends, HTTPException

from ..models import user_model
from ..utils.permissions import is_admin
from ..utils.security import decode_token


async def current_user(session: str | None = Cookie(default=None)) -> dict:
    if not session:
        raise HTTPException(401, "Sign in to continue.")
    try:
        uid = decode_token(session)
    except jwt.PyJWTError:
        raise HTTPException(401, "Session expired. Sign in again.")
    user = await user_model.find_by_id(ObjectId(uid))
    if not user:
        raise HTTPException(401, "Account not found.")
    return user


async def require_admin(user: dict = Depends(current_user)) -> dict:
    if not is_admin(user):
        raise HTTPException(403, "Admins only.")
    return user
