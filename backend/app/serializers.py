def user_out(u):
    if not u:
        return {"id": None, "name": "Deleted user", "department": None}
    return {"id": str(u["_id"]), "name": u["name"], "department": u.get("department"),
            "handle": "@" + u["email"].split("@")[0]}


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
        "created_at": d["created_at"].isoformat() + "Z",
    }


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
        "created_at": c["created_at"].isoformat() + "Z",
    }
