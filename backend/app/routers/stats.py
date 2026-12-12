from datetime import timedelta

from fastapi import APIRouter, Depends

from ..auth import current_user
from ..db import db
from ..serializers import user_out
from ..streaks import badges, compute, today

router = APIRouter(prefix="/api/stats", tags=["stats"])


@router.get("/me")
async def my_stats(user=Depends(current_user)):
    days = await db.posts.distinct("day", {"user_id": user["_id"]})
    s = compute(days)
    since = (today() - timedelta(days=364)).isoformat()
    heat = {r["_id"]: r["n"] async for r in db.posts.aggregate([
        {"$match": {"user_id": user["_id"], "day": {"$gte": since}}},
        {"$group": {"_id": "$day", "n": {"$sum": 1}}}])}
    recent = [{
        "id": str(p["_id"]), "title": p["title"], "kind": p.get("kind", "solution"), "number": p.get("number"),
        "difficulty": p.get("difficulty"), "language": p.get("language"),
        "time_complexity": p.get("time_complexity"), "space_complexity": p.get("space_complexity"),
        "day": p["day"], "created_at": p["created_at"].isoformat() + "Z",
    } async for p in db.posts.find({"user_id": user["_id"]}).sort("created_at", -1).limit(8)]
    return {
        **s,
        "total_posts": await db.posts.count_documents({"user_id": user["_id"]}),
        "badges": badges(s["best"]),
        "heatmap": heat,
        "recent": recent,
    }


@router.get("/leaderboard")
async def leaderboard(user=Depends(current_user)):
    rows = [r async for r in db.posts.aggregate(
        [{"$group": {"_id": "$user_id", "days": {"$addToSet": "$day"}, "posts": {"$sum": 1}}}]
    )]
    users = {u["_id"]: u async for u in db.users.find({"_id": {"$in": [r["_id"] for r in rows]}})}
    out = []
    for r in rows:
        s = compute(r["days"])
        out.append({"user": user_out(users.get(r["_id"])), "posts": r["posts"], **s,
                    "badges": [b for b in badges(s["best"]) if b["earned"]]})
    out.sort(key=lambda x: (x["current"], x["best"], x["posts"]), reverse=True)
    return out[:50]


@router.get("/tags")
async def popular_tags(user=Depends(current_user)):
    rows = db.posts.aggregate([
        {"$unwind": "$tags"}, {"$group": {"_id": "$tags", "n": {"$sum": 1}}},
        {"$sort": {"n": -1}}, {"$limit": 12}])
    return [{"tag": r["_id"], "count": r["n"]} async for r in rows]
