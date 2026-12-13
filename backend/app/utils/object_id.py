from bson import ObjectId
from fastapi import HTTPException


def to_object_id(value: str) -> ObjectId:
    """Convert a string id from the URL/body to an ObjectId, or answer 404."""
    try:
        return ObjectId(value)
    except Exception:
        raise HTTPException(404, "Not found")
