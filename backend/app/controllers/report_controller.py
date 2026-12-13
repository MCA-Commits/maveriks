"""Business logic for reporting content and moderating reports.

Users file reports against posts or comments. Admins list the open
reports and either remove the content or dismiss the report.
"""
from datetime import datetime

from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from ..models import post_model, report_model, user_model, comment_model
from ..schemas.report_schema import ReportIn, ResolveIn
from ..utils.object_id import to_object_id
from ..views.report_view import report_out
from .comment_controller import remove_comment_tree


# ---------------------------------------------------------------------------
# Filing a report
# ---------------------------------------------------------------------------

async def create_report(body: ReportIn, user: dict) -> dict:
    """File a report from `user` against a post or comment."""
    target_id = to_object_id(body.target_id)

    # Only the owner id is needed to run the checks below.
    target = await report_model.find_target(
        body.target_type, target_id, {"user_id": 1}
    )
    if not target:
        raise HTTPException(404, "That content no longer exists.")

    # Reporting your own content makes no sense.
    if target["user_id"] == user["_id"]:
        raise HTTPException(400, "You can't report your own content.")

    # A blank note is stored as None rather than an empty string.
    note = (body.note or "").strip() or None

    report_doc = {
        "target_type": body.target_type,
        "target_id": target_id,
        "reporter_id": user["_id"],
        "reason": body.reason,
        "note": note,
        "status": "open",
        "created_at": datetime.utcnow(),
    }

    try:
        await report_model.create(report_doc)
    except DuplicateKeyError:
        # A unique index stops the same user reporting the same item twice.
        raise HTTPException(409, "You've already reported this.")
    return {"ok": True}


# ---------------------------------------------------------------------------
# Moderation queue
# ---------------------------------------------------------------------------

async def list_open_reports() -> list[dict]:
    """Return every open report with its target, reporter and author."""
    out = []
    for r in await report_model.find_open():
        # Skip the heavy audio payload; moderators only need the text.
        target = await report_model.find_target(
            r["target_type"], r["target_id"], {"audio": 0}
        )
        reporter = await user_model.find_by_id(r["reporter_id"])

        # The target may already be deleted, so the author can be missing.
        author = None
        if target:
            author = await user_model.find_by_id(target["user_id"])

        out.append(report_out(r, target, reporter, author))
    return out


async def resolve_report(report_id: str, body: ResolveIn, admin: dict) -> dict:
    """Resolve a report by removing the content or dismissing the report."""
    r = await report_model.find_by_id(to_object_id(report_id))
    if not r:
        raise HTTPException(404, "Report not found")

    removing = body.action == "remove"
    if removing:
        await _remove_target(r)

    # Close every open report on this target, not just the one clicked.
    final_status = "removed" if removing else "dismissed"
    await report_model.close_open_for_target(
        r["target_id"], final_status, admin["_id"]
    )
    return {"ok": True}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

async def _remove_target(report: dict) -> None:
    """Delete the reported post or comment (with its replies)."""
    if report["target_type"] == "post":
        # Remove the post first, then every comment that belonged to it.
        await post_model.delete_by_id(report["target_id"])
        await comment_model.delete_by_post(report["target_id"])
    else:
        # Comment: remove it and all nested replies, fixing the post counter.
        c = await comment_model.find_by_id(report["target_id"], {"audio": 0})
        if c:
            await remove_comment_tree(c)
