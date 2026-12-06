"""Order records and immutable item snapshots."""

from sqlalchemy import func

from app.extensions import db


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(db.String(40), nullable=False, unique=True, index=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    status = db.Column(
        db.Enum("pending", "processing", "shipped", "delivered", "cancelled", name="order_status"),
        nullable=False,
        default="pending",
        server_default="pending",
        index=True,
    )
    delivery_name = db.Column(db.String(160), nullable=False)
    delivery_phone = db.Column(db.String(32), nullable=False)
    delivery_address = db.Column(db.String(500), nullable=False)
    payment_method = db.Column(db.String(32), nullable=False, default="cash_on_delivery", server_default="cash_on_delivery")
    subtotal = db.Column(db.Numeric(10, 2), nullable=False)
    shipping_fee = db.Column(db.Numeric(10, 2), nullable=False, default=70, server_default="70.00")
    total = db.Column(db.Numeric(10, 2), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp(), index=True)
    updated_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())
    cancelled_at = db.Column(db.DateTime, nullable=True)

    customer = db.relationship("User", back_populates="orders")
    items = db.relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    inventory_movements = db.relationship("InventoryMovement", back_populates="order")


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"), nullable=True, index=True)
    product_name = db.Column(db.String(180), nullable=False)
    image_path = db.Column(db.String(500), nullable=True)
    unit_price = db.Column(db.Numeric(10, 2), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    line_total = db.Column(db.Numeric(10, 2), nullable=False)

    order = db.relationship("Order", back_populates="items")
    product = db.relationship("Product")
