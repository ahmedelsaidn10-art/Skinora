"""Business rules and serialization for the administrator dashboard."""

from app.core.errors import ApiError
from app.features.dashboard import repository

ORDER_STATUSES = ("pending", "processing", "shipped", "delivered", "cancelled")


def get_admin_dashboard(admin_id):
    admin = repository.find_admin(admin_id)
    if not admin or not admin.is_active or admin.role != "admin":
        raise ApiError("Administrator account was not found. Sign in again.", "ADMIN_NOT_FOUND", 404)

    counts = repository.get_counts()
    by_status = {status: counts["statusCounts"].get(status, 0) for status in ORDER_STATUSES}
    return {
        "stats": {
            "totalProducts": counts["totalProducts"],
            "totalOrders": counts["totalOrders"],
            "totalCustomers": counts["totalCustomers"],
            "pendingOrders": by_status["pending"],
        },
        "statusCounts": by_status,
        "recentOrders": [
            {
                "orderNumber": order.order_number,
                "createdAt": order.created_at.isoformat() if order.created_at else None,
                "status": order.status,
                "customerName": order.delivery_name,
                "total": float(order.total),
            }
            for order in repository.list_recent_orders()
        ],
    }
