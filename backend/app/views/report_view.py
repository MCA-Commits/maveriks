"""JSON shapes for moderation reports."""
from ..utils.dates import to_utc_iso


def _preview_text(target):
    if not target:
        return None
    return target.get("explanation") or target.get("text") or ("[voice note]" if target.get("has_audio") else "")


def report_out(r, target, reporter, author):
    text = _preview_text(target)
    return {
        "id": str(r["_id"]),
        "target_type": r["target_type"],
        "reason": r["reason"],
        "note": r.get("note"),
        "reporter": reporter["name"] if reporter else "Unknown",
        "author": author["name"] if author else "Unknown",
        "title": target.get("title") if target else None,
        "preview": text[:240] if text is not None else None,
        "created_at": to_utc_iso(r["created_at"]),
    }
