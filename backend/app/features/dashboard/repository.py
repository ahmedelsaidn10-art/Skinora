"""Database access for the administrator dashboard."""

from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.features.orders.models import Order
from app.features.products.models import Product
from app.features.users.models import User


def find_admin(user_id):
    return db.session.get(User, user_id)


def get_counts():
    total_products = db.session.scalar(select(func.count(Product.id)).where(Product.is_active.is_(True))) or 0
    total_orders = db.session.scalar(select(func.count(Order.id))) or 0
    total_customers = db.session.scalar(
        select(func.count(User.id)).where(User.role == "customer", User.is_active.is_(True))
    ) or 0
    rows = db.session.execute(select(Order.status, func.count(Order.id)).group_by(Order.status)).all()
    return {
        "totalProducts": total_products,
        "totalOrders": total_orders,
        "totalCustomers": total_customers,
        "statusCounts": {status: count for status, count in rows},
    }


def list_recent_orders(limit=5):
    statement = (
        select(Order)
        .options(selectinload(Order.customer))
        .order_by(Order.created_at.desc(), Order.id.desc())
        .limit(limit)
    )
    return list(db.session.scalars(statement))
