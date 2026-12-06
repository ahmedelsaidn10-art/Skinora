"""HTTP response coordination for wishlist actions."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.wishlist import service


def _run(message, action):
    try:
        return success_response(message, action())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def list_wishlist(user_id):
    return _run("Wishlist loaded.", lambda: service.list_wishlist(user_id))


def add_item(user_id, payload):
    return _run("Product added to your wishlist.", lambda: service.add_wishlist_item(user_id, payload))


def remove_item(user_id, product_slug):
    return _run("Product removed from your wishlist.", lambda: service.remove_wishlist_item(user_id, product_slug))
