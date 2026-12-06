"""Database access for customer orders and stock movements."""

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.features.cart.models import CartItem
from app.features.inventory.models import InventoryMovement
from app.features.orders.models import Order, OrderItem
from app.features.products.models import Product
from app.features.users.models import User


def find_customer(user_id):
    return db.session.get(User, user_id)


def find_admin(user_id):
    return db.session.get(User, user_id)


def lock_cart_items(user_id):
    statement = (
        select(CartItem)
        .where(CartItem.user_id == user_id)
        .order_by(CartItem.product_id)
        .with_for_update()
    )
    return list(db.session.scalars(statement))


def lock_product(product_id):
    return db.session.scalar(select(Product).where(Product.id == product_id).with_for_update())


def add_order(order):
    db.session.add(order)


def flush():
    db.session.flush()


def add_order_item(item):
    db.session.add(item)


def add_inventory_movement(movement):
    db.session.add(movement)


def clear_cart_items(items):
    for item in items:
        db.session.delete(item)


def find_customer_order(user_id, order_number):
    statement = select(Order).where(Order.customer_id == user_id, Order.order_number == order_number)
    return db.session.scalar(statement)


def list_customer_orders(user_id):
    statement = (
        select(Order)
        .where(Order.customer_id == user_id)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    return list(db.session.scalars(statement))


def lock_customer_order(user_id, order_number):
    statement = (
        select(Order)
        .where(Order.customer_id == user_id, Order.order_number == order_number)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .with_for_update()
    )
    return db.session.scalar(statement)


def list_all_orders():
    statement = (
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.product), selectinload(Order.customer))
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    return list(db.session.scalars(statement))


def lock_order(order_number):
    statement = (
        select(Order)
        .where(Order.order_number == order_number)
        .options(selectinload(Order.items).selectinload(OrderItem.product))
        .with_for_update()
    )
    return db.session.scalar(statement)


def commit():
    db.session.commit()


def rollback():
    db.session.rollback()
