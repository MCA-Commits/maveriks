"""Business logic for comments, replies, voice notes and likes."""
import base64
from datetime import datetime

from fastapi import HTTPException

from ..models import comment_model, post_model, user_model
from ..schemas.comment_schema import CommentIn
from ..utils.object_id import to_object_id
from ..views.comment_view import comment_out

MAX_AUDIO = 1_000_000  # bytes, ~60s of low-bitrate speech


async def _with_authors(docs: list[dict], me_id) -> list[dict]:
    authors = await user_model.find_map_by_ids(list({c["user_id"] for c in docs}))
    return [comment_out(c, authors.get(c["user_id"]), me_id) for c in docs]


async def remove_comment_tree(comment: dict) -> None:
    """Delete a comment with all nested replies and fix the post's counter."""
    gone, frontier = [comment["_id"]], [comment["_id"]]
    while frontier:
        frontier = await comment_model.find_child_ids(frontier)
        gone += frontier
    await comment_model.delete_many_by_ids(gone)
    await post_model.increment_comment_count(comment["post_id"], -len(gone))


async def list_comments(post_id: str, user: dict) -> list[dict]:
    docs = await comment_model.find_by_post(to_object_id(post_id))
    return await _with_authors(docs, user["_id"])


async def add_comment(post_id: str, body: CommentIn, user: dict) -> dict:
    pid = to_object_id(post_id)
    if not await post_model.find_by_id(pid, {"_id": 1}):
        raise HTTPException(404, "Post not found")

    parent = to_object_id(body.parent_id) if body.parent_id else None
    if parent and not await comment_model.find_in_post(parent, pid):
        raise HTTPException(404, "The comment you're replying to no longer exists.")

    doc = {
        "post_id": pid, "parent_id": parent, "user_id": user["_id"],
        "text": body.text.strip(), "likes": [], "created_at": datetime.utcnow(),
    }
    if body.audio:
        doc.update(_decode_voice_note(body))

    doc["_id"] = await comment_model.create(doc)
    await post_model.increment_comment_count(pid, 1)
    return (await _with_authors([doc], user["_id"]))[0]


def _decode_voice_note(body: CommentIn) -> dict:
    try:
        raw = base64.b64decode(body.audio, validate=True)
    except Exception:
        raise HTTPException(400, "The voice note couldn't be read. Record it again.")
    if len(raw) > MAX_AUDIO:
        raise HTTPException(413, "That voice note is too large. Keep it under a minute.")
    return {
        "audio": comment_model.audio_binary(raw), "audio_mime": body.audio_mime or "audio/webm",
        "duration": body.duration or 0, "has_audio": True,
    }


async def get_audio(comment_id: str) -> tuple[bytes, str]:
    c = await comment_model.find_audio(to_object_id(comment_id))
    if not c or not c.get("audio"):
        raise HTTPException(404, "No voice note")
    return bytes(c["audio"]), c.get("audio_mime", "audio/webm")


async def toggle_like(comment_id: str, user: dict) -> dict:
    c = await comment_model.find_by_id(to_object_id(comment_id), {"likes": 1})
    if not c:
        raise HTTPException(404, "Comment not found")
    liked, count = await comment_model.toggle_like(c, user["_id"])
    return {"likes": count, "liked": liked}


async def delete_comment(comment_id: str, user: dict) -> None:
    c = await comment_model.find_owned(to_object_id(comment_id), user["_id"])
    if not c:
        raise HTTPException(404, "Comment not found, or it isn't yours.")
    await remove_comment_tree(c)
