"""HTTP response coordination for customer carts."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.cart import service


def _run(message, action):
    try:
        return success_response(message, action())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def get_cart(user_id):
    return _run("Cart loaded.", lambda: service.list_cart(user_id))


def add_item(user_id, payload):
    return _run("Product added to your cart.", lambda: service.add_item(user_id, payload))


def set_quantity(user_id, slug, payload):
    return _run("Cart quantity updated.", lambda: service.set_quantity(user_id, slug, payload))


def remove_item(user_id, slug):
    return _run("Product removed from your cart.", lambda: service.remove_item(user_id, slug))


def clear_cart(user_id):
    return _run("Cart cleared.", lambda: service.clear_cart(user_id))
