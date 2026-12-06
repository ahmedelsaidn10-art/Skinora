"""Request/response coordination for dashboard data."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.dashboard import service


def get_admin_dashboard(admin_id):
    try:
        return success_response("Dashboard loaded.", service.get_admin_dashboard(admin_id))
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)
