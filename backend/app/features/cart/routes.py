"""Authenticated customer cart routes."""

from flask import Blueprint, request

from app.core.authentication import current_customer_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.cart import controller

cart_bp = Blueprint("cart", __name__, url_prefix="/api/v1/cart")


def _run_authenticated(action):
    try:
        return action(current_customer_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@cart_bp.get("")
def get_cart():
    return _run_authenticated(controller.get_cart)


@cart_bp.post("/items")
def add_cart_item():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _run_authenticated(lambda user_id: controller.add_item(user_id, payload))


@cart_bp.patch("/items/<string:product_slug>")
def update_cart_item(product_slug):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _run_authenticated(lambda user_id: controller.set_quantity(user_id, product_slug, payload))


@cart_bp.delete("/items/<string:product_slug>")
def remove_cart_item(product_slug):
    return _run_authenticated(lambda user_id: controller.remove_item(user_id, product_slug))


@cart_bp.delete("")
def clear_cart():
    return _run_authenticated(controller.clear_cart)
