from fastapi import APIRouter, Depends, Query

from ..controllers import post_controller
from ..middleware.auth_middleware import current_user
from ..schemas.post_schema import PostIn

router = APIRouter(prefix="/api/posts", tags=["posts"])


@router.get("")
async def list_posts(
    skip: int = Query(0, ge=0), limit: int = Query(20, ge=1, le=50),
    q: str | None = None, kind: str | None = None, difficulty: str | None = None,
    tag: str | None = None, language: str | None = None, sort: str = "new",
    bookmarked: bool = False, mine: bool = False, user=Depends(current_user),
):
    return await post_controller.list_posts(
        user, skip=skip, limit=limit, q=q, kind=kind, difficulty=difficulty, tag=tag,
        language=language, sort=sort, bookmarked=bookmarked, mine=mine)


@router.post("", status_code=201)
async def create_post(body: PostIn, user=Depends(current_user)):
    return await post_controller.create_post(body, user)


@router.post("/{post_id}/upvote")
async def upvote(post_id: str, user=Depends(current_user)):
    return await post_controller.upvote(post_id, user)


@router.post("/{post_id}/bookmark")
async def bookmark(post_id: str, user=Depends(current_user)):
    return await post_controller.bookmark(post_id, user)


@router.delete("/{post_id}", status_code=204)
async def delete_post(post_id: str, user=Depends(current_user)):
    await post_controller.delete_post(post_id, user)
