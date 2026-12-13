"""Data access for the `users` collection."""
from bson import ObjectId

from ..config.database import db


async def find_by_id(user_id: ObjectId) -> dict | None:
    return await db.users.find_one({"_id": user_id})


async def find_by_email(email: str) -> dict | None:
    return await db.users.find_one({"email": email})


async def create(user: dict) -> ObjectId:
    """Insert a user. Raises DuplicateKeyError if the email already exists."""
    return (await db.users.insert_one(user)).inserted_id


async def find_map_by_ids(user_ids: list[ObjectId]) -> dict[ObjectId, dict]:
    """Return {user_id: user_doc} for the given ids (used to attach authors to posts/comments)."""
    return {u["_id"]: u async for u in db.users.find({"_id": {"$in": user_ids}})}
