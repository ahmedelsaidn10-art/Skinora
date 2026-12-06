"""HTTP routes for the administrator dashboard."""

from flask import Blueprint

from app.core.authentication import current_admin_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.dashboard import controller

dashboard_bp = Blueprint("dashboard", __name__, url_prefix="/api/v1/dashboard")


@dashboard_bp.get("/admin")
def get_admin_dashboard():
    try:
        return controller.get_admin_dashboard(current_admin_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)
