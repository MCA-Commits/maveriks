import base64
from datetime import datetime

from bson import Binary
from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import current_user
from ..db import db
from ..schemas import CommentIn
from ..serializers import comment_out
from .posts import oid

router = APIRouter(prefix="/api", tags=["comments"])
MAX_AUDIO = 1_000_000  # bytes, ~60s of low-bitrate speech


async def _out(docs, me_id):
    users = {u["_id"]: u async for u in db.users.find({"_id": {"$in": list({c["user_id"] for c in docs})}})}
    return [comment_out(c, users.get(c["user_id"]), me_id) for c in docs]


async def remove_comment_tree(c: dict):
    """Delete a comment with all nested replies and fix the post's counter."""
    gone, frontier = [c["_id"]], [c["_id"]]
    while frontier:
        frontier = [k["_id"] async for k in db.comments.find({"parent_id": {"$in": frontier}}, {"_id": 1})]
        gone += frontier
    await db.comments.delete_many({"_id": {"$in": gone}})
    await db.posts.update_one({"_id": c["post_id"]}, {"$inc": {"comment_count": -len(gone)}})


@router.get("/posts/{post_id}/comments")
async def list_comments(post_id: str, user=Depends(current_user)):
    docs = await db.comments.find({"post_id": oid(post_id)}, {"audio": 0}).sort("created_at", 1).to_list(1000)
    return await _out(docs, user["_id"])


@router.post("/posts/{post_id}/comments", status_code=201)
async def add_comment(post_id: str, body: CommentIn, user=Depends(current_user)):
    pid = oid(post_id)
    if not await db.posts.find_one({"_id": pid}, {"_id": 1}):
        raise HTTPException(404, "Post not found")
    parent = oid(body.parent_id) if body.parent_id else None
    if parent and not await db.comments.find_one({"_id": parent, "post_id": pid}, {"_id": 1}):
        raise HTTPException(404, "The comment you're replying to no longer exists.")
    doc = {
        "post_id": pid, "parent_id": parent, "user_id": user["_id"],
        "text": body.text.strip(), "likes": [], "created_at": datetime.utcnow(),
    }
    if body.audio:
        try:
            raw = base64.b64decode(body.audio, validate=True)
        except Exception:
            raise HTTPException(400, "The voice note couldn't be read. Record it again.")
        if len(raw) > MAX_AUDIO:
            raise HTTPException(413, "That voice note is too large. Keep it under a minute.")
        doc.update({"audio": Binary(raw), "audio_mime": body.audio_mime or "audio/webm",
                    "duration": body.duration or 0, "has_audio": True})
    doc["_id"] = (await db.comments.insert_one(doc)).inserted_id
    await db.posts.update_one({"_id": pid}, {"$inc": {"comment_count": 1}})
    return (await _out([doc], user["_id"]))[0]


@router.get("/comments/{comment_id}/audio")
async def comment_audio(comment_id: str, user=Depends(current_user)):
    c = await db.comments.find_one({"_id": oid(comment_id)}, {"audio": 1, "audio_mime": 1})
    if not c or not c.get("audio"):
        raise HTTPException(404, "No voice note")
    return Response(bytes(c["audio"]), media_type=c.get("audio_mime", "audio/webm"),
                    headers={"Cache-Control": "private, max-age=3600"})


@router.post("/comments/{comment_id}/like")
async def toggle_like(comment_id: str, user=Depends(current_user)):
    c = await db.comments.find_one({"_id": oid(comment_id)}, {"likes": 1})
    if not c:
        raise HTTPException(404, "Comment not found")
    uid = user["_id"]
    liked = uid in c.get("likes", [])
    await db.comments.update_one({"_id": c["_id"]}, {"$pull": {"likes": uid}} if liked else {"$addToSet": {"likes": uid}})
    return {"likes": len(c.get("likes", [])) + (-1 if liked else 1), "liked": not liked}


@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment(comment_id: str, user=Depends(current_user)):
    c = await db.comments.find_one({"_id": oid(comment_id), "user_id": user["_id"]}, {"audio": 0})
    if not c:
        raise HTTPException(404, "Comment not found, or it isn't yours.")
    await remove_comment_tree(c)
