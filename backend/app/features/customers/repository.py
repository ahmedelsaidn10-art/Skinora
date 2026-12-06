"""Database access for administrator customer views."""

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.features.orders.models import Order
from app.features.users.models import User


def find_admin(user_id):
    return db.session.get(User, user_id)


def list_customers():
    statement = (
        select(User)
        .where(User.role == "customer")
        .options(selectinload(User.orders))
        .order_by(User.created_at.desc(), User.id.desc())
    )
    return list(db.session.scalars(statement))


def find_customer(customer_id):
    statement = (
        select(User)
        .where(User.id == customer_id, User.role == "customer")
        .options(selectinload(User.orders).selectinload(Order.items))
    )
    return db.session.scalar(statement)
