"""Authenticated customer order routes."""

from flask import Blueprint, request

from app.core.authentication import current_customer_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.orders import controller

orders_bp = Blueprint("orders", __name__, url_prefix="/api/v1/orders")


def _authenticated(action):
    try:
        return action(current_customer_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@orders_bp.post("")
def create_order():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _authenticated(lambda user_id: controller.create_order(user_id, payload))


@orders_bp.get("/<string:order_number>")
def get_order(order_number):
    return _authenticated(lambda user_id: controller.get_order(user_id, order_number))


@orders_bp.get("")
def list_orders():
    return _authenticated(controller.list_orders)


@orders_bp.post("/<string:order_number>/cancel")
def cancel_order(order_number):
    return _authenticated(lambda user_id: controller.cancel_order(user_id, order_number))
