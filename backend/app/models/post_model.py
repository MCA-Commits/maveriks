"""Data access for the `posts` collection (feed queries, votes, bookmarks, stats aggregations)."""
import re

from bson import ObjectId

from ..config.database import db

KINDS = {"solution", "question", "discussion"}


# ---------- queries ----------
def build_feed_filter(
    user_id: ObjectId, *, q=None, kind=None, difficulty=None, tag=None,
    language=None, sort="new", bookmarked=False, mine=False,
) -> dict:
    f: dict = {}
    if q and q.strip():
        rx = {"$regex": re.escape(q.strip()[:60]), "$options": "i"}
        f["$or"] = [{"title": rx}, {"explanation": rx}, {"tags": rx}]
        if q.strip().isdigit():
            f["$or"].append({"number": int(q.strip())})
    if kind:
        ks = [k for k in kind.split(",") if k in KINDS]
        f["kind"] = {"$in": ks + ([None] if "solution" in ks else [])}  # old posts have no kind
    if difficulty:
        f["difficulty"] = difficulty
    if tag:
        f["tags"] = tag
    if language:
        f["language"] = language
    if bookmarked:
        f["bookmarks"] = user_id
    if mine:
        f["user_id"] = user_id
    if sort == "unanswered":
        f["kind"] = "question"
        f["comment_count"] = {"$not": {"$gt": 0}}
    return f


def feed_sort_order(sort: str) -> list[tuple]:
    if sort == "top":
        return [("upvote_count", -1), ("created_at", -1)]
    return [("created_at", -1)]


async def find_many(filters: dict, sort: list[tuple], skip: int, limit: int) -> list[dict]:
    return await db.posts.find(filters).sort(sort).skip(skip).limit(limit).to_list(limit)


async def find_by_id(post_id: ObjectId, projection: dict | None = None) -> dict | None:
    return await db.posts.find_one({"_id": post_id}, projection)


async def find_by_id_with_user(post_id: ObjectId) -> dict | None:
    """Used by reports: only the author id is needed."""
    return await db.posts.find_one({"_id": post_id}, {"user_id": 1})


# ---------- writes ----------
async def create(doc: dict) -> ObjectId:
    return (await db.posts.insert_one(doc)).inserted_id


async def toggle_membership(post: dict, user_id: ObjectId, field: str, counter: str | None = None):
    """Add/remove the user from an array field (upvotes, bookmarks).
    Returns (now_on, new_length_of_array)."""
    has = user_id in post.get(field, [])
    update = {"$pull": {field: user_id}} if has else {"$addToSet": {field: user_id}}
    if counter:
        update["$inc"] = {counter: -1 if has else 1}
    await db.posts.update_one({"_id": post["_id"]}, update)
    return (not has), len(post.get(field, [])) + (-1 if has else 1)


async def increment_comment_count(post_id: ObjectId, amount: int) -> None:
    await db.posts.update_one({"_id": post_id}, {"$inc": {"comment_count": amount}})


async def delete_owned(post_id: ObjectId, user_id: ObjectId) -> int:
    """Delete a post only if the user wrote it. Returns how many were deleted (0 or 1)."""
    return (await db.posts.delete_one({"_id": post_id, "user_id": user_id})).deleted_count


async def delete_by_id(post_id: ObjectId) -> None:
    await db.posts.delete_one({"_id": post_id})


# ---------- stats ----------
async def distinct_days(user_id: ObjectId) -> list[str]:
    return await db.posts.distinct("day", {"user_id": user_id})


async def heatmap_counts(user_id: ObjectId, since_day: str) -> dict[str, int]:
    cursor = db.posts.aggregate([
        {"$match": {"user_id": user_id, "day": {"$gte": since_day}}},
        {"$group": {"_id": "$day", "n": {"$sum": 1}}},
    ])
    return {r["_id"]: r["n"] async for r in cursor}


async def recent_by_user(user_id: ObjectId, limit: int = 8) -> list[dict]:
    return [p async for p in db.posts.find({"user_id": user_id}).sort("created_at", -1).limit(limit)]


async def count_by_user(user_id: ObjectId) -> int:
    return await db.posts.count_documents({"user_id": user_id})


async def posting_days_per_user() -> list[dict]:
    """One row per user: {_id: user_id, days: [...], posts: n} - input for the leaderboard."""
    return [r async for r in db.posts.aggregate(
        [{"$group": {"_id": "$user_id", "days": {"$addToSet": "$day"}, "posts": {"$sum": 1}}}]
    )]


async def top_tags(limit: int = 12) -> list[dict]:
    cursor = db.posts.aggregate([
        {"$unwind": "$tags"}, {"$group": {"_id": "$tags", "n": {"$sum": 1}}},
        {"$sort": {"n": -1}}, {"$limit": limit},
    ])
    return [r async for r in cursor]
