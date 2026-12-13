"""JSON shapes for streak / leaderboard / tag statistics."""
from ..utils.dates import to_utc_iso
from ..utils.streaks import badges
from .user_view import user_out


def recent_post_out(p):
    return {
        "id": str(p["_id"]), "title": p["title"], "kind": p.get("kind", "solution"), "number": p.get("number"),
        "difficulty": p.get("difficulty"), "language": p.get("language"),
        "time_complexity": p.get("time_complexity"), "space_complexity": p.get("space_complexity"),
        "day": p["day"], "created_at": to_utc_iso(p["created_at"]),
    }


def my_stats_out(streak, total_posts, heatmap, recent_posts):
    return {
        **streak,
        "total_posts": total_posts,
        "badges": badges(streak["best"]),
        "heatmap": heatmap,
        "recent": [recent_post_out(p) for p in recent_posts],
    }


def leaderboard_entry_out(user, posts, streak):
    return {
        "user": user_out(user), "posts": posts, **streak,
        "badges": [b for b in badges(streak["best"]) if b["earned"]],
    }


def tag_out(row):
    return {"tag": row["_id"], "count": row["n"]}
