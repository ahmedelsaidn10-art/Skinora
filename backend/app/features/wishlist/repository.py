"""Database access for customer wishlists."""

from sqlalchemy import select

from app.extensions import db
from app.features.products.models import Product
from app.features.users.models import User
from app.features.wishlist.models import WishlistItem


def find_user(user_id):
    return db.session.get(User, user_id)


def list_items(user_id):
    statement = (
        select(WishlistItem)
        .where(WishlistItem.user_id == user_id)
        .join(WishlistItem.product)
        .where(Product.is_active.is_(True))
        .order_by(WishlistItem.created_at.desc(), WishlistItem.product_id.desc())
    )
    return list(db.session.scalars(statement))


def find_active_product_by_slug(slug):
    return db.session.scalar(
        select(Product).where(Product.slug == slug, Product.is_active.is_(True))
    )


def find_item(user_id, product_id):
    return db.session.get(WishlistItem, (user_id, product_id))


def add_item(user_id, product_id):
    item = WishlistItem(user_id=user_id, product_id=product_id)
    db.session.add(item)
    return item


def delete_item(item):
    db.session.delete(item)


def commit():
    db.session.commit()


def rollback():
    db.session.rollback()
