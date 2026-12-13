"""Small rule checks based on configuration (college domain, admin list)."""
from fastapi import HTTPException

from ..config import settings


def require_college_email(email: str) -> str:
    email = email.strip().lower()
    if not email.endswith("@" + settings.allowed_domain.lower()):
        raise HTTPException(403, f"Only @{settings.allowed_domain} email addresses can register.")
    return email


def is_admin(user: dict) -> bool:
    admins = {e.strip().lower() for e in settings.admin_emails.split(",") if e.strip()}
    return user["email"].lower() in admins
