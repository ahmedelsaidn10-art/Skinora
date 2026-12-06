"""Database access for customer carts."""

from sqlalchemy import select

from app.extensions import db
from app.features.cart.models import CartItem
from app.features.products.models import Product
from app.features.users.models import User


def find_user(user_id):
    return db.session.get(User, user_id)


def list_items(user_id):
    statement = (
        select(CartItem)
        .join(CartItem.product)
        .where(CartItem.user_id == user_id, Product.is_active.is_(True))
        .order_by(CartItem.created_at, CartItem.product_id)
    )
    return list(db.session.scalars(statement))


def find_active_product_by_slug(slug):
    return db.session.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))


def find_item(user_id, product_id):
    return db.session.get(CartItem, (user_id, product_id))


def add_item(user_id, product_id, quantity):
    item = CartItem(user_id=user_id, product_id=product_id, quantity=quantity)
    db.session.add(item)
    return item


def delete_item(item):
    db.session.delete(item)


def clear_items(user_id):
    for item in list_items(user_id):
        db.session.delete(item)


def commit():
    db.session.commit()


def rollback():
    db.session.rollback()
