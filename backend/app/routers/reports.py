from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from pymongo.errors import DuplicateKeyError

from ..auth import current_user, require_admin
from ..db import db
from .comments import remove_comment_tree
from .posts import oid

router = APIRouter(prefix="/api", tags=["reports"])


class ReportIn(BaseModel):
    target_type: Literal["post", "comment"]
    target_id: str
    reason: Literal["spam", "harassment", "inappropriate", "plagiarism", "other"]
    note: str | None = Field(default=None, max_length=300)


class ResolveIn(BaseModel):
    action: Literal["dismiss", "remove"]


def _coll(kind: str):
    return db.posts if kind == "post" else db.comments


@router.post("/reports", status_code=201)
async def create_report(body: ReportIn, user=Depends(current_user)):
    tid = oid(body.target_id)
    t = await _coll(body.target_type).find_one({"_id": tid}, {"user_id": 1})
    if not t:
        raise HTTPException(404, "That content no longer exists.")
    if t["user_id"] == user["_id"]:
        raise HTTPException(400, "You can't report your own content.")
    try:
        await db.reports.insert_one({
            "target_type": body.target_type, "target_id": tid, "reporter_id": user["_id"],
            "reason": body.reason, "note": (body.note or "").strip() or None,
            "status": "open", "created_at": datetime.utcnow(),
        })
    except DuplicateKeyError:
        raise HTTPException(409, "You've already reported this.")
    return {"ok": True}


@router.get("/admin/reports")
async def list_reports(admin=Depends(require_admin)):
    rows = await db.reports.find({"status": "open"}).sort("created_at", -1).limit(100).to_list(100)
    out = []
    for r in rows:
        t = await _coll(r["target_type"]).find_one({"_id": r["target_id"]}, {"audio": 0})
        reporter = await db.users.find_one({"_id": r["reporter_id"]})
        author = await db.users.find_one({"_id": t["user_id"]}) if t else None
        text = (t.get("explanation") or t.get("text") or ("[voice note]" if t.get("has_audio") else "")) if t else None
        out.append({
            "id": str(r["_id"]), "target_type": r["target_type"], "reason": r["reason"], "note": r.get("note"),
            "reporter": reporter["name"] if reporter else "Unknown",
            "author": author["name"] if author else "Unknown",
            "title": t.get("title") if t else None,
            "preview": text[:240] if text is not None else None,
            "created_at": r["created_at"].isoformat() + "Z",
        })
    return out


@router.post("/admin/reports/{report_id}/resolve")
async def resolve_report(report_id: str, body: ResolveIn, admin=Depends(require_admin)):
    r = await db.reports.find_one({"_id": oid(report_id)})
    if not r:
        raise HTTPException(404, "Report not found")
    if body.action == "remove":
        if r["target_type"] == "post":
            await db.posts.delete_one({"_id": r["target_id"]})
            await db.comments.delete_many({"post_id": r["target_id"]})
        else:
            c = await db.comments.find_one({"_id": r["target_id"]}, {"audio": 0})
            if c:
                await remove_comment_tree(c)
    await db.reports.update_many(
        {"target_id": r["target_id"], "status": "open"},
        {"$set": {"status": "removed" if body.action == "remove" else "dismissed",
                  "resolved_by": admin["_id"], "resolved_at": datetime.utcnow()}})
    return {"ok": True}
