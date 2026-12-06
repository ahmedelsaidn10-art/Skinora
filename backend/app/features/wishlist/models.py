"""Customer product wishlists."""

from sqlalchemy import func

from app.extensions import db


class WishlistItem(db.Model):
    __tablename__ = "wishlist_items"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), primary_key=True)
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp())

    user = db.relationship("User", back_populates="wishlist_items")
    product = db.relationship("Product")
