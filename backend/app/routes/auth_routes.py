from fastapi import APIRouter, Depends, Response

from ..controllers import auth_controller
from ..middleware.auth_middleware import current_user
from ..schemas.auth_schema import LoginIn, RegisterIn

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", status_code=201)
async def register(body: RegisterIn, response: Response):
    return await auth_controller.register(body, response)


@router.post("/login")
async def login(body: LoginIn, response: Response):
    return await auth_controller.login(body, response)


@router.get("/me")
async def me(user=Depends(current_user)):
    return auth_controller.me(user)


@router.post("/logout", status_code=204)
async def logout(response: Response):
    auth_controller.logout(response)
