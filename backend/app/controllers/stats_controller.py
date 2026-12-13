"""Business logic for streaks, the leaderboard and popular tags."""
from datetime import timedelta

from ..models import post_model, user_model
from ..utils.streaks import compute, today
from ..views.stats_view import leaderboard_entry_out, my_stats_out, tag_out


async def my_stats(user: dict) -> dict:
    uid = user["_id"]
    streak = compute(await post_model.distinct_days(uid))
    since = (today() - timedelta(days=364)).isoformat()
    return my_stats_out(
        streak,
        total_posts=await post_model.count_by_user(uid),
        heatmap=await post_model.heatmap_counts(uid, since),
        recent_posts=await post_model.recent_by_user(uid, limit=8),
    )


async def leaderboard(limit: int = 50) -> list[dict]:
    rows = await post_model.posting_days_per_user()
    users = await user_model.find_map_by_ids([r["_id"] for r in rows])
    out = []
    for r in rows:
        streak = compute(r["days"])
        out.append(leaderboard_entry_out(users.get(r["_id"]), r["posts"], streak))
    out.sort(key=lambda x: (x["current"], x["best"], x["posts"]), reverse=True)
    return out[:limit]


async def popular_tags() -> list[dict]:
    return [tag_out(r) for r in await post_model.top_tags(limit=12)]
