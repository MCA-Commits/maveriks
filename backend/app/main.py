"""Application entry point: builds the FastAPI app and wires everything together."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .middleware.error_handlers import register_error_handlers
from .middleware.index_middleware import register_index_middleware
from .routes import register_routes


def create_app() -> FastAPI:
    app = FastAPI(title="KEC LeetBlog API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_index_middleware(app)
    register_error_handlers(app)
    register_routes(app)
    return app


app = create_app()
