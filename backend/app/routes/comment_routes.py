from fastapi import APIRouter, Depends, Response

from ..controllers import comment_controller
from ..middleware.auth_middleware import current_user
from ..schemas.comment_schema import CommentIn

router = APIRouter(prefix="/api", tags=["comments"])


@router.get("/posts/{post_id}/comments")
async def list_comments(post_id: str, user=Depends(current_user)):
    return await comment_controller.list_comments(post_id, user)


@router.post("/posts/{post_id}/comments", status_code=201)
async def add_comment(post_id: str, body: CommentIn, user=Depends(current_user)):
    return await comment_controller.add_comment(post_id, body, user)


@router.get("/comments/{comment_id}/audio")
async def comment_audio(comment_id: str, user=Depends(current_user)):
    data, mime = await comment_controller.get_audio(comment_id)
    return Response(data, media_type=mime, headers={"Cache-Control": "private, max-age=3600"})


@router.post("/comments/{comment_id}/like")
async def toggle_like(comment_id: str, user=Depends(current_user)):
    return await comment_controller.toggle_like(comment_id, user)


@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment(comment_id: str, user=Depends(current_user)):
    await comment_controller.delete_comment(comment_id, user)
