"""Business logic for posts: feed, create, upvote, bookmark, delete.

Each function here is called by the route layer. It validates the request,
talks to the models (database access) and returns plain dicts that the
views have already serialized for the client.
"""
from datetime import datetime

from fastapi import HTTPException

from ..models import comment_model, post_model, user_model
from ..schemas.post_schema import PostIn
from ..utils.object_id import to_object_id
from ..utils.streaks import today_str
from ..views.post_view import post_out


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _with_authors(docs: list[dict], me_id) -> list[dict]:
    """Attach each post's author and serialize.

    Authors are fetched in one query for all posts instead of one query
    per post. `me_id` lets the view mark which posts the current user
    has upvoted or bookmarked.
    """
    # Collect each author id once, even if they wrote several posts.
    unique_author_ids = list({d["user_id"] for d in docs})

    # One database round trip: {user_id: user_doc}.
    authors = await user_model.find_map_by_ids(unique_author_ids)

    # Build the client-facing shape for every post, in the original order.
    serialized = []
    for d in docs:
        author = authors.get(d["user_id"])
        serialized.append(post_out(d, author, me_id))
    return serialized


async def _get_post_or_404(post_id: str) -> dict:
    """Return the post document, or raise a 404 if it doesn't exist."""
    post = await post_model.find_by_id(to_object_id(post_id))
    if not post:
        raise HTTPException(404, "Post not found")
    return post


# ---------------------------------------------------------------------------
# Feed
# ---------------------------------------------------------------------------

async def list_posts(
    user: dict,
    *,
    skip: int,
    limit: int,
    q,
    kind,
    difficulty,
    tag,
    language,
    sort,
    bookmarked,
    mine,
) -> list[dict]:
    """Return one page of posts matching the given filters.

    `skip` and `limit` drive pagination; every other argument narrows the
    feed (search text, kind, difficulty, tag, language, bookmarks, own posts).
    """
    # Translate the request filters into a database query.
    filters = post_model.build_feed_filter(
        user["_id"],
        q=q,
        kind=kind,
        difficulty=difficulty,
        tag=tag,
        language=language,
        sort=sort,
        bookmarked=bookmarked,
        mine=mine,
    )

    # Decide the ordering (for example most upvoted or newest first).
    sort_order = post_model.feed_sort_order(sort)

    # Fetch the requested page, then attach authors for display.
    docs = await post_model.find_many(filters, sort_order, skip, limit)
    return await _with_authors(docs, user["_id"])


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

async def create_post(body: PostIn, user: dict) -> dict:
    """Create a post for `user` and return it serialized."""
    doc = {
        # Fields supplied by the client (title, explanation, code, tags, ...).
        **body.model_dump(),
        # Fields the server owns and the client cannot set.
        "user_id": user["_id"],
        "day": today_str(),
        "created_at": datetime.utcnow(),
        # Counters and membership lists all start empty.
        "upvotes": [],
        "upvote_count": 0,
        "bookmarks": [],
        "comment_count": 0,
    }

    # The database assigns the id; keep it on the document we return.
    doc["_id"] = await post_model.create(doc)

    serialized = await _with_authors([doc], user["_id"])
    return serialized[0]


# ---------------------------------------------------------------------------
# Reactions
# ---------------------------------------------------------------------------

async def upvote(post_id: str, user: dict) -> dict:
    """Toggle the current user's upvote and return the new state."""
    post = await _get_post_or_404(post_id)

    # `on` is True when the upvote was added, False when it was removed.
    on, count = await post_model.toggle_membership(
        post, user["_id"], "upvotes", "upvote_count"
    )
    return {"upvoted": on, "upvotes": count}


async def bookmark(post_id: str, user: dict) -> dict:
    """Toggle the current user's bookmark and return the new state."""
    post = await _get_post_or_404(post_id)

    # Bookmarks keep no counter, so the second return value is ignored.
    on, _ = await post_model.toggle_membership(post, user["_id"], "bookmarks")
    return {"bookmarked": on}


# ---------------------------------------------------------------------------
# Delete
# ---------------------------------------------------------------------------

async def delete_post(post_id: str, user: dict) -> None:
    """Delete a post the user owns, along with all of its comments."""
    pid = to_object_id(post_id)

    # `delete_owned` only succeeds if the post belongs to this user.
    deleted = await post_model.delete_owned(pid, user["_id"])
    if not deleted:
        raise HTTPException(404, "Post not found, or it isn't yours.")

    # Comments are removed only after the post itself is gone.
    await comment_model.delete_by_post(pid)
