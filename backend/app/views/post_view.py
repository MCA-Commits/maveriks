"""JSON shapes for posts."""
from ..utils.dates import to_utc_iso
from .user_view import user_out


def post_out(d, author, me_id):
    up = d.get("upvotes", [])
    return {
        "id": str(d["_id"]),
        "user": user_out(author),
        "kind": d.get("kind", "solution"),
        "title": d["title"],
        "number": d.get("number"),
        "difficulty": d.get("difficulty"),
        "url": d.get("url"),
        "explanation": d["explanation"],
        "language": d.get("language"),
        "code": d.get("code"),
        "time_complexity": d.get("time_complexity"),
        "space_complexity": d.get("space_complexity"),
        "tags": d.get("tags", []),
        "upvotes": len(up),
        "upvoted": me_id in up,
        "bookmarked": me_id in d.get("bookmarks", []),
        "day": d["day"],
        "comment_count": max(0, d.get("comment_count", 0)),
        "created_at": to_utc_iso(d["created_at"]),
    }
