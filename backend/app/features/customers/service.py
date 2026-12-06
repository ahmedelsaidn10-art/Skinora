"""Business rules and serialization for administrator customer views."""

from app.core.errors import ApiError
from app.features.customers import repository


def _admin(admin_id):
    admin = repository.find_admin(admin_id)
    if not admin or not admin.is_active or admin.role != "admin":
        raise ApiError("Administrator account was not found. Sign in again.", "ADMIN_NOT_FOUND", 404)


def _summary(customer):
    orders = customer.orders
    return {
        "id": customer.id,
        "name": customer.full_name,
        "email": customer.email,
        "registered": customer.created_at.isoformat() if customer.created_at else None,
        "isActive": customer.is_active,
        "isEmailVerified": customer.is_email_verified,
        "ordersCount": len(orders),
        "deliveredValue": float(sum((order.total for order in orders if order.status == "delivered"), start=0)),
    }


def list_customers(admin_id):
    _admin(admin_id)
    return {"items": [_summary(customer) for customer in repository.list_customers()]}


def get_customer(admin_id, customer_id):
    _admin(admin_id)
    customer = repository.find_customer(customer_id)
    if not customer:
        raise ApiError("Customer was not found.", "CUSTOMER_NOT_FOUND", 404)
    data = _summary(customer)
    data["orders"] = [
        {
            "id": order.order_number,
            "date": order.created_at.isoformat() if order.created_at else None,
            "amount": float(order.total),
            "status": order.status,
            "itemsCount": sum(item.quantity for item in order.items),
        }
        for order in sorted(customer.orders, key=lambda item: (item.created_at, item.id), reverse=True)
    ]
    data["deliveredOrdersCount"] = sum(order.status == "delivered" for order in customer.orders)
    data["cancelledOrdersCount"] = sum(order.status == "cancelled" for order in customer.orders)
    return data
