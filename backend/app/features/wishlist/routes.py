"""HTTP routes for verified customer wishlists."""

from flask import Blueprint, request

from app.core.authentication import current_customer_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.wishlist import controller

wishlist_bp = Blueprint("wishlist", __name__, url_prefix="/api/v1/wishlist")


def _run_authenticated(action):
    try:
        return action(current_customer_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@wishlist_bp.get("")
def get_wishlist():
    return _run_authenticated(controller.list_wishlist)


@wishlist_bp.post("/items")
def add_wishlist_item():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _run_authenticated(lambda user_id: controller.add_item(user_id, payload))


@wishlist_bp.delete("/items/<string:product_slug>")
def remove_wishlist_item(product_slug):
    return _run_authenticated(lambda user_id: controller.remove_item(user_id, product_slug))
