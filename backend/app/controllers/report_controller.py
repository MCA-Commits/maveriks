"""Business logic for reporting content and moderating reports."""
from datetime import datetime

from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from ..models import post_model, report_model, user_model, comment_model
from ..schemas.report_schema import ReportIn, ResolveIn
from ..utils.object_id import to_object_id
from ..views.report_view import report_out
from .comment_controller import remove_comment_tree


async def create_report(body: ReportIn, user: dict) -> dict:
    target_id = to_object_id(body.target_id)
    target = await report_model.find_target(body.target_type, target_id, {"user_id": 1})
    if not target:
        raise HTTPException(404, "That content no longer exists.")
    if target["user_id"] == user["_id"]:
        raise HTTPException(400, "You can't report your own content.")
    try:
        await report_model.create({
            "target_type": body.target_type, "target_id": target_id, "reporter_id": user["_id"],
            "reason": body.reason, "note": (body.note or "").strip() or None,
            "status": "open", "created_at": datetime.utcnow(),
        })
    except DuplicateKeyError:
        raise HTTPException(409, "You've already reported this.")
    return {"ok": True}


async def list_open_reports() -> list[dict]:
    out = []
    for r in await report_model.find_open():
        target = await report_model.find_target(r["target_type"], r["target_id"], {"audio": 0})
        reporter = await user_model.find_by_id(r["reporter_id"])
        author = await user_model.find_by_id(target["user_id"]) if target else None
        out.append(report_out(r, target, reporter, author))
    return out


async def resolve_report(report_id: str, body: ResolveIn, admin: dict) -> dict:
    r = await report_model.find_by_id(to_object_id(report_id))
    if not r:
        raise HTTPException(404, "Report not found")
    if body.action == "remove":
        await _remove_target(r)
    await report_model.close_open_for_target(
        r["target_id"], "removed" if body.action == "remove" else "dismissed", admin["_id"])
    return {"ok": True}


async def _remove_target(report: dict) -> None:
    if report["target_type"] == "post":
        await post_model.delete_by_id(report["target_id"])
        await comment_model.delete_by_post(report["target_id"])
    else:
        c = await comment_model.find_by_id(report["target_id"], {"audio": 0})
        if c:
            await remove_comment_tree(c)
