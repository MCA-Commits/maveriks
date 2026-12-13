"""Data access for the `reports` collection (moderation)."""
from datetime import datetime

from bson import ObjectId

from ..config.database import db


def _target_collection(target_type: str):
    return db.posts if target_type == "post" else db.comments


async def find_target(target_type: str, target_id: ObjectId, projection: dict | None = None) -> dict | None:
    """Look up the reported post or comment."""
    return await _target_collection(target_type).find_one({"_id": target_id}, projection)


async def create(doc: dict) -> None:
    """Insert a report. Raises DuplicateKeyError if this user already reported the target."""
    await db.reports.insert_one(doc)


async def find_open(limit: int = 100) -> list[dict]:
    return await db.reports.find({"status": "open"}).sort("created_at", -1).limit(limit).to_list(limit)


async def find_by_id(report_id: ObjectId) -> dict | None:
    return await db.reports.find_one({"_id": report_id})


async def close_open_for_target(target_id: ObjectId, status: str, admin_id: ObjectId) -> None:
    """Mark every open report about the same target as resolved."""
    await db.reports.update_many(
        {"target_id": target_id, "status": "open"},
        {"$set": {"status": status, "resolved_by": admin_id, "resolved_at": datetime.utcnow()}},
    )
