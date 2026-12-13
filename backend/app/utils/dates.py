from datetime import datetime


def to_utc_iso(value: datetime) -> str:
    """Naive UTC datetime -> ISO string with a trailing Z."""
    return value.isoformat() + "Z"
