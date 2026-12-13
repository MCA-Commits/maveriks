from fastapi import APIRouter, Depends

from ..controllers import report_controller
from ..middleware.auth_middleware import current_user, require_admin
from ..schemas.report_schema import ReportIn, ResolveIn

router = APIRouter(prefix="/api", tags=["reports"])


@router.post("/reports", status_code=201)
async def create_report(body: ReportIn, user=Depends(current_user)):
    return await report_controller.create_report(body, user)


@router.get("/admin/reports")
async def list_reports(admin=Depends(require_admin)):
    return await report_controller.list_open_reports()


@router.post("/admin/reports/{report_id}/resolve")
async def resolve_report(report_id: str, body: ResolveIn, admin=Depends(require_admin)):
    return await report_controller.resolve_report(report_id, body, admin)
