import re
from datetime import datetime

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import current_user
from ..db import db
from ..schemas import PostIn
from ..serializers import post_out
from ..streaks import today_str

router = APIRouter(prefix="/api/posts", tags=["posts"])
KINDS = {"solution", "question", "discussion"}


def oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except Exception:
        raise HTTPException(404, "Not found")


async def hydrate(docs: list[dict], me_id) -> list[dict]:
    uids = list({d["user_id"] for d in docs})
    users = {u["_id"]: u async for u in db.users.find({"_id": {"$in": uids}})}
    return [post_out(d, users.get(d["user_id"]), me_id) for d in docs]


@router.get("")
async def list_posts(
    skip: int = Query(0, ge=0), limit: int = Query(20, ge=1, le=50),
    q: str | None = None, kind: str | None = None, difficulty: str | None = None,
    tag: str | None = None, language: str | None = None, sort: str = "new",
    bookmarked: bool = False, mine: bool = False, user=Depends(current_user),
):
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
        f["bookmarks"] = user["_id"]
    if mine:
        f["user_id"] = user["_id"]
    if sort == "unanswered":
        f["kind"] = "question"
        f["comment_count"] = {"$not": {"$gt": 0}}
    order = [("upvote_count", -1), ("created_at", -1)] if sort == "top" else [("created_at", -1)]
    docs = await db.posts.find(f).sort(order).skip(skip).limit(limit).to_list(limit)
    return await hydrate(docs, user["_id"])


@router.post("", status_code=201)
async def create_post(body: PostIn, user=Depends(current_user)):
    doc = {
        **body.model_dump(), "user_id": user["_id"], "day": today_str(), "created_at": datetime.utcnow(),
        "upvotes": [], "upvote_count": 0, "bookmarks": [], "comment_count": 0,
    }
    doc["_id"] = (await db.posts.insert_one(doc)).inserted_id
    return (await hydrate([doc], user["_id"]))[0]


async def _toggle(post_id: str, user, field: str, counter: str | None):
    p = await db.posts.find_one({"_id": oid(post_id)})
    if not p:
        raise HTTPException(404, "Post not found")
    uid = user["_id"]
    has = uid in p.get(field, [])
    upd = {"$pull": {field: uid}} if has else {"$addToSet": {field: uid}}
    if counter:
        upd["$inc"] = {counter: -1 if has else 1}
    await db.posts.update_one({"_id": p["_id"]}, upd)
    return not has, len(p.get(field, [])) + (-1 if has else 1)


@router.post("/{post_id}/upvote")
async def upvote(post_id: str, user=Depends(current_user)):
    on, n = await _toggle(post_id, user, "upvotes", "upvote_count")
    return {"upvoted": on, "upvotes": n}


@router.post("/{post_id}/bookmark")
async def bookmark(post_id: str, user=Depends(current_user)):
    on, _ = await _toggle(post_id, user, "bookmarks", None)
    return {"bookmarked": on}


@router.delete("/{post_id}", status_code=204)
async def delete_post(post_id: str, user=Depends(current_user)):
    pid = oid(post_id)
    res = await db.posts.delete_one({"_id": pid, "user_id": user["_id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Post not found, or it isn't yours.")
    await db.comments.delete_many({"post_id": pid})
