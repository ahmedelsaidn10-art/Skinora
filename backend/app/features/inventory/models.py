"""Inventory adjustment audit records."""

from sqlalchemy import func

from app.extensions import db


class InventoryMovement(db.Model):
    __tablename__ = "inventory_movements"
    __table_args__ = (db.Index("ix_inventory_movements_product_created", "product_id", "created_at"),)

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    actor_user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    movement_type = db.Column(db.Enum("order_created", "order_cancelled", "admin_adjustment", name="inventory_movement_type"), nullable=False)
    quantity_change = db.Column(db.Integer, nullable=False)
    quantity_before = db.Column(db.Integer, nullable=False)
    quantity_after = db.Column(db.Integer, nullable=False)
    note = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp(), index=True)

    product = db.relationship("Product")
    order = db.relationship("Order", back_populates="inventory_movements")
    actor = db.relationship("User")
