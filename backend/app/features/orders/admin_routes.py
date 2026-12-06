"""Administrator order management routes."""

from flask import Blueprint, request

from app.core.authentication import current_admin_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.orders import controller

admin_orders_bp = Blueprint("admin_orders", __name__, url_prefix="/api/v1/admin/orders")


def _authenticated(action):
    try:
        return action(current_admin_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@admin_orders_bp.get("")
def list_orders():
    return _authenticated(controller.list_admin_orders)


@admin_orders_bp.patch("/<string:order_number>/status")
def update_status(order_number):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _authenticated(lambda admin_id: controller.update_admin_status(admin_id, order_number, payload))
