"""Registers every router on the FastAPI app."""
from fastapi import FastAPI

from . import auth_routes, comment_routes, health_routes, post_routes, report_routes, stats_routes

ALL_ROUTERS = (
    auth_routes.router,
    post_routes.router,
    comment_routes.router,
    stats_routes.router,
    report_routes.router,
    health_routes.router,
)


def register_routes(app: FastAPI) -> None:
    for router in ALL_ROUTERS:
        app.include_router(router)
