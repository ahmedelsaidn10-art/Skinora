"""Customer cart items persisted by account."""

from sqlalchemy import func

from app.extensions import db


class CartItem(db.Model):
    __tablename__ = "cart_items"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), primary_key=True)
    quantity = db.Column(db.Integer, nullable=False, default=1, server_default="1")
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp())
    updated_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    user = db.relationship("User", back_populates="cart_items")
    product = db.relationship("Product")
