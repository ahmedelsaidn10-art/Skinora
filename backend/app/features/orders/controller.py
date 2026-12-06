"""HTTP response coordination for customer orders."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.orders import service


def _run(message, action, status_code=200):
    try:
        return success_response(message, action(), status_code)
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def create_order(user_id, payload):
    return _run("Your order was placed successfully.", lambda: service.create_order(user_id, payload), 201)


def get_order(user_id, order_number):
    return _run("Order loaded.", lambda: service.get_order(user_id, order_number))


def list_orders(user_id):
    return _run("Orders loaded.", lambda: service.list_orders(user_id))


def cancel_order(user_id, order_number):
    return _run("Your order was cancelled.", lambda: service.cancel_order(user_id, order_number))


def list_admin_orders(admin_id):
    return _run("Orders loaded.", lambda: service.list_all_orders(admin_id))


def update_admin_status(admin_id, order_number, payload):
    return _run("Order status updated.", lambda: service.update_order_status(admin_id, order_number, payload.get("status")))
