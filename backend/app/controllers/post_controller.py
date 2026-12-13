"""Business logic for posts: feed, create, upvote, bookmark, delete."""
from datetime import datetime

from fastapi import HTTPException

from ..models import comment_model, post_model, user_model
from ..schemas.post_schema import PostIn
from ..utils.object_id import to_object_id
from ..utils.streaks import today_str
from ..views.post_view import post_out


async def _with_authors(docs: list[dict], me_id) -> list[dict]:
    """Attach each post's author and serialize."""
    authors = await user_model.find_map_by_ids(list({d["user_id"] for d in docs}))
    return [post_out(d, authors.get(d["user_id"]), me_id) for d in docs]


async def _get_post_or_404(post_id: str) -> dict:
    post = await post_model.find_by_id(to_object_id(post_id))
    if not post:
        raise HTTPException(404, "Post not found")
    return post


async def list_posts(
    user: dict, *, skip: int, limit: int, q, kind, difficulty, tag, language, sort, bookmarked, mine,
) -> list[dict]:
    filters = post_model.build_feed_filter(
        user["_id"], q=q, kind=kind, difficulty=difficulty, tag=tag,
        language=language, sort=sort, bookmarked=bookmarked, mine=mine)
    docs = await post_model.find_many(filters, post_model.feed_sort_order(sort), skip, limit)
    return await _with_authors(docs, user["_id"])


async def create_post(body: PostIn, user: dict) -> dict:
    doc = {
        **body.model_dump(), "user_id": user["_id"], "day": today_str(), "created_at": datetime.utcnow(),
        "upvotes": [], "upvote_count": 0, "bookmarks": [], "comment_count": 0,
    }
    doc["_id"] = await post_model.create(doc)
    return (await _with_authors([doc], user["_id"]))[0]


async def upvote(post_id: str, user: dict) -> dict:
    post = await _get_post_or_404(post_id)
    on, count = await post_model.toggle_membership(post, user["_id"], "upvotes", "upvote_count")
    return {"upvoted": on, "upvotes": count}


async def bookmark(post_id: str, user: dict) -> dict:
    post = await _get_post_or_404(post_id)
    on, _ = await post_model.toggle_membership(post, user["_id"], "bookmarks")
    return {"bookmarked": on}


async def delete_post(post_id: str, user: dict) -> None:
    pid = to_object_id(post_id)
    if not await post_model.delete_owned(pid, user["_id"]):
        raise HTTPException(404, "Post not found, or it isn't yours.")
    await comment_model.delete_by_post(pid)
