"""JSON shapes for users."""
from ..utils.permissions import is_admin


def user_out(u):
    if not u:
        return {"id": None, "name": "Deleted user", "department": None}
    return {"id": str(u["_id"]), "name": u["name"], "department": u.get("department"),
            "handle": "@" + u["email"].split("@")[0]}


def account_out(u):
    """The signed-in user's own profile (adds email + admin flag)."""
    return {**user_out(u), "email": u["email"], "is_admin": is_admin(u)}
