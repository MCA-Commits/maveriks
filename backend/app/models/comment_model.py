"""Data access for the `comments` collection."""
from bson import Binary, ObjectId

from ..config.database import db


async def find_by_post(post_id: ObjectId, limit: int = 1000) -> list[dict]:
    """All comments of a post, oldest first, without the heavy audio payload."""
    return await db.comments.find({"post_id": post_id}, {"audio": 0}).sort("created_at", 1).to_list(limit)


async def find_by_id(comment_id: ObjectId, projection: dict | None = None) -> dict | None:
    return await db.comments.find_one({"_id": comment_id}, projection)


async def find_owned(comment_id: ObjectId, user_id: ObjectId) -> dict | None:
    return await db.comments.find_one({"_id": comment_id, "user_id": user_id}, {"audio": 0})


async def find_in_post(comment_id: ObjectId, post_id: ObjectId) -> dict | None:
    """Checks that a comment exists inside the given post (used to validate reply targets)."""
    return await db.comments.find_one({"_id": comment_id, "post_id": post_id}, {"_id": 1})


async def find_audio(comment_id: ObjectId) -> dict | None:
    return await db.comments.find_one({"_id": comment_id}, {"audio": 1, "audio_mime": 1})


async def create(doc: dict) -> ObjectId:
    return (await db.comments.insert_one(doc)).inserted_id


def audio_binary(raw: bytes) -> Binary:
    return Binary(raw)


async def toggle_like(comment: dict, user_id: ObjectId):
    """Returns (now_liked, new_like_count). `comment` must include its `likes` field."""
    liked = user_id in comment.get("likes", [])
    await db.comments.update_one(
        {"_id": comment["_id"]},
        {"$pull": {"likes": user_id}} if liked else {"$addToSet": {"likes": user_id}},
    )
    return (not liked), len(comment.get("likes", [])) + (-1 if liked else 1)


async def find_child_ids(parent_ids: list[ObjectId]) -> list[ObjectId]:
    return [k["_id"] async for k in db.comments.find({"parent_id": {"$in": parent_ids}}, {"_id": 1})]


async def delete_many_by_ids(ids: list[ObjectId]) -> None:
    await db.comments.delete_many({"_id": {"$in": ids}})


async def delete_by_post(post_id: ObjectId) -> None:
    await db.comments.delete_many({"post_id": post_id})
