"""JSON shapes for comments."""
from ..utils.dates import to_utc_iso
from .user_view import user_out


def comment_out(c, author, me_id):
    likes = c.get("likes", [])
    return {
        "id": str(c["_id"]),
        "post_id": str(c["post_id"]),
        "parent_id": str(c["parent_id"]) if c.get("parent_id") else None,
        "user": user_out(author),
        "text": c["text"],
        "has_audio": bool(c.get("has_audio")),
        "duration": c.get("duration"),
        "likes": len(likes),
        "liked": me_id in likes,
        "created_at": to_utc_iso(c["created_at"]),
    }
