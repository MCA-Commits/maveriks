"""Business logic for comments, replies, voice notes and likes."""
import base64
from datetime import datetime

from fastapi import HTTPException

from ..models import comment_model, post_model, user_model
from ..schemas.comment_schema import CommentIn
from ..utils.object_id import to_object_id
from ..views.comment_view import comment_out

MAX_AUDIO = 1_000_000  # bytes, ~60s of low-bitrate speech


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _with_authors(docs: list[dict], me_id) -> list[dict]:
    """Attach each comment's author and serialize.

    Authors are looked up in a single query. `me_id` lets the view mark
    which comments the current user has liked.
    """
    unique_author_ids = list({c["user_id"] for c in docs})
    authors = await user_model.find_map_by_ids(unique_author_ids)

    serialized = []
    for c in docs:
        author = authors.get(c["user_id"])
        serialized.append(comment_out(c, author, me_id))
    return serialized


async def remove_comment_tree(comment: dict) -> None:
    """Delete a comment with all nested replies and fix the post's counter."""
    # `gone` collects every id to delete; `frontier` is the current level
    # of the tree whose children we still need to look up.
    gone = [comment["_id"]]
    frontier = [comment["_id"]]

    # Walk down the reply tree one level at a time until no replies remain.
    while frontier:
        frontier = await comment_model.find_child_ids(frontier)
        gone += frontier

    await comment_model.delete_many_by_ids(gone)

    # Lower the post's comment count by the number of comments removed.
    await post_model.increment_comment_count(comment["post_id"], -len(gone))


# ---------------------------------------------------------------------------
# Read
# ---------------------------------------------------------------------------

async def list_comments(post_id: str, user: dict) -> list[dict]:
    """Return every comment on a post, with authors attached."""
    docs = await comment_model.find_by_post(to_object_id(post_id))
    return await _with_authors(docs, user["_id"])


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

async def add_comment(post_id: str, body: CommentIn, user: dict) -> dict:
    """Add a comment or reply (optionally with a voice note) to a post."""
    pid = to_object_id(post_id)

    # Only the id is needed to confirm that the post exists.
    if not await post_model.find_by_id(pid, {"_id": 1}):
        raise HTTPException(404, "Post not found")

    # A reply must point at a comment that belongs to this same post.
    parent = to_object_id(body.parent_id) if body.parent_id else None
    if parent and not await comment_model.find_in_post(parent, pid):
        raise HTTPException(404, "The comment you're replying to no longer exists.")

    doc = {
        "post_id": pid,
        "parent_id": parent,
        "user_id": user["_id"],
        "text": body.text.strip(),
        "likes": [],
        "created_at": datetime.utcnow(),
    }

    # Voice note fields are added only when audio was sent.
    if body.audio:
        doc.update(_decode_voice_note(body))

    doc["_id"] = await comment_model.create(doc)

    # Keep the post's comment counter in step with the new comment.
    await post_model.increment_comment_count(pid, 1)

    serialized = await _with_authors([doc], user["_id"])
    return serialized[0]


def _decode_voice_note(body: CommentIn) -> dict:
    """Validate the base64 audio and return the fields to store with it."""
    try:
        # validate=True rejects stray characters instead of skipping them.
        raw = base64.b64decode(body.audio, validate=True)
    except Exception:
        raise HTTPException(400, "The voice note couldn't be read. Record it again.")

    if len(raw) > MAX_AUDIO:
        raise HTTPException(413, "That voice note is too large. Keep it under a minute.")

    return {
        "audio": comment_model.audio_binary(raw),
        "audio_mime": body.audio_mime or "audio/webm",
        "duration": body.duration or 0,
        "has_audio": True,
    }


# ---------------------------------------------------------------------------
# Voice notes and likes
# ---------------------------------------------------------------------------

async def get_audio(comment_id: str) -> tuple[bytes, str]:
    """Return the raw voice note bytes and their MIME type."""
    c = await comment_model.find_audio(to_object_id(comment_id))
    if not c or not c.get("audio"):
        raise HTTPException(404, "No voice note")
    return bytes(c["audio"]), c.get("audio_mime", "audio/webm")


async def toggle_like(comment_id: str, user: dict) -> dict:
    """Toggle the current user's like and return the new state."""
    # Only the likes list is needed to flip the like.
    c = await comment_model.find_by_id(to_object_id(comment_id), {"likes": 1})
    if not c:
        raise HTTPException(404, "Comment not found")

    liked, count = await comment_model.toggle_like(c, user["_id"])
    return {"likes": count, "liked": liked}


# ---------------------------------------------------------------------------
# Delete
# ---------------------------------------------------------------------------

async def delete_comment(comment_id: str, user: dict) -> None:
    """Delete a comment the user owns, including all nested replies."""
    # `find_owned` returns nothing if the comment belongs to someone else.
    c = await comment_model.find_owned(to_object_id(comment_id), user["_id"])
    if not c:
        raise HTTPException(404, "Comment not found, or it isn't yours.")
    await remove_comment_tree(c)
