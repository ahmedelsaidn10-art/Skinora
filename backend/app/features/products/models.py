"""Skincare products and references to static frontend images."""

from sqlalchemy import func

from app.extensions import db


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True)
    name = db.Column(db.String(180), nullable=False)
    slug = db.Column(db.String(200), nullable=False, unique=True, index=True)
    description = db.Column(db.Text, nullable=False)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    skin_type = db.Column(db.String(120), nullable=True)
    key_ingredients = db.Column(db.String(255), nullable=True)
    size = db.Column(db.String(80), nullable=True)
    # Editorial product-page fields. Every one is optional: the storefront renders
    # a block only when the administrator has filled it in.
    title_accent = db.Column(db.String(120), nullable=True)
    tagline = db.Column(db.String(400), nullable=True)
    step_badge = db.Column(db.String(160), nullable=True)
    authenticity_note = db.Column(db.String(160), nullable=True)
    delivery_note = db.Column(db.String(160), nullable=True)
    texture_image = db.Column(db.String(500), nullable=True)
    page_details = db.Column(db.JSON, nullable=True)
    stock_quantity = db.Column(db.Integer, nullable=False, default=0, server_default="0")
    is_featured = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    is_active = db.Column(db.Boolean, nullable=False, default=True, server_default=db.true())
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp())
    updated_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    category = db.relationship("Category", back_populates="products")
    images = db.relationship("ProductImage", back_populates="product", cascade="all, delete-orphan", order_by="ProductImage.position")


class ProductImage(db.Model):
    __tablename__ = "product_images"
    __table_args__ = (db.UniqueConstraint("product_id", "image_path", name="uq_product_images_product_path"),)

    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    image_path = db.Column(db.String(500), nullable=False)
    alt_text = db.Column(db.String(255), nullable=True)
    is_primary = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    position = db.Column(db.SmallInteger, nullable=False, default=0, server_default="0")
    product = db.relationship("Product", back_populates="images")
