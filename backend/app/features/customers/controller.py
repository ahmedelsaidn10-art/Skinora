"""Request/response coordination for administrator customer views."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.customers import service


def _run(message, action):
    try:
        return success_response(message, action())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def list_admin_customers(admin_id):
    return _run("Customers loaded.", lambda: service.list_customers(admin_id))


def get_admin_customer(admin_id, customer_id):
    return _run("Customer loaded.", lambda: service.get_customer(admin_id, customer_id))
