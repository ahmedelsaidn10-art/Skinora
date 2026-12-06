"""Administrator customer management endpoints."""

from flask import Blueprint

from app.core.authentication import current_admin_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.customers import controller

admin_customers_bp = Blueprint("admin_customers", __name__, url_prefix="/api/v1/admin/customers")


def _authenticated(action):
    try:
        return action(current_admin_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@admin_customers_bp.get("")
def list_customers():
    return _authenticated(controller.list_admin_customers)


@admin_customers_bp.get("/<int:customer_id>")
def get_customer(customer_id):
    return _authenticated(lambda admin_id: controller.get_admin_customer(admin_id, customer_id))
