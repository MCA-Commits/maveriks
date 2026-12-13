"""Global exception handlers."""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(PyMongoError)
    async def db_down(_: Request, __: PyMongoError):
        return JSONResponse(status_code=503, content={
            "detail": "The database is unreachable. Check MONGO_URI and the Atlas network access list."})
