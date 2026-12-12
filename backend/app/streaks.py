"""Streak + badge logic. A "day" is a calendar day in IST (Asia/Kolkata)."""
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")

BADGES = [
    (7, "Week Warrior"),
    (30, "30-Day Streak"),
    (50, "50-Day Streak"),
    (100, "100-Day Streak"),
    (200, "200-Day Streak"),
    (365, "Year of Code"),
]


def today() -> date:
    return datetime.now(IST).date()


def today_str() -> str:
    return today().isoformat()


def compute(day_strs) -> dict:
    days = sorted({date.fromisoformat(d) for d in day_strs})
    best = run = 0
    prev = None
    for d in days:
        run = run + 1 if prev and (d - prev).days == 1 else 1
        best = max(best, run)
        prev = d
    present = set(days)
    t = today()
    k = t if t in present else t - timedelta(days=1)  # streak survives until midnight
    current = 0
    while k in present:
        current += 1
        k -= timedelta(days=1)
    return {"current": current, "best": best, "active_days": len(days), "posted_today": t in present}


def badges(best: int) -> list[dict]:
    return [{"days": n, "name": name, "earned": best >= n} for n, name in BADGES]
