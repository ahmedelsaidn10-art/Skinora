"""Administrator product catalog actions."""

import re
import unicodedata
from decimal import Decimal, InvalidOperation
from pathlib import Path

from flask import current_app
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.errors import ApiError
from app.features.products import repository
from app.features.products.models import Product, ProductImage
from app.features.products.service import _serialize_product


def _admin(admin_id):
    user = repository.find_admin(admin_id)
    if not user or not user.is_active or user.role != "admin":
        raise ApiError("Administrator account was not found. Sign in again.", "ADMIN_NOT_FOUND", 404)


def _serialize_admin_product(product):
    result = _serialize_product(product)
    result["images"] = [image.image_path for image in product.images]
    result["isFeatured"] = product.is_featured
    result["isActive"] = product.is_active
    return result


def list_products(admin_id):
    _admin(admin_id)
    items = [_serialize_admin_product(product) for product in repository.list_admin_products()]
    return {"items": items, "count": len(items)}


def get_product(admin_id, slug):
    _admin(admin_id)
    product = repository.find_admin_product(slug)
    if not product:
        raise ApiError("Product was not found.", "PRODUCT_NOT_FOUND", 404)
    return _serialize_admin_product(product)


def _slugify(name):
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")
    return (slug or "skinora-product")[:180]


def _required_text(payload, key, label, limit):
    value = str(payload.get(key) or "").strip()
    if not value or len(value) > limit:
        raise ApiError(f"Enter a {label} no longer than {limit} characters.", "INVALID_PRODUCT", 400)
    return value


def _validated_payload(payload):
    if not isinstance(payload, dict):
        raise ApiError("Send product details as a JSON object.", "INVALID_REQUEST", 400)

    name = _required_text(payload, "name", "product name", 180)
    description = _required_text(payload, "description", "product description", 10000)
    skin_type = _required_text(payload, "skinType", "skin type", 120)
    key_ingredients = _required_text(payload, "keyIngredients", "key ingredients", 255)
    size = _required_text(payload, "size", "size or volume", 80)
    category_name = _required_text(payload, "categoryName", "product category", 120)
    category_slug = _slugify(category_name)
    if not category_slug:
        raise ApiError("Enter a valid product category.", "INVALID_CATEGORY", 400)

    try:
        price = Decimal(str(payload.get("price")))
    except (InvalidOperation, TypeError, ValueError):
        raise ApiError("Enter a valid product price.", "INVALID_PRICE", 400)
    if not price.is_finite() or price <= 0 or price > Decimal("1000000"):
        raise ApiError("Product price must be greater than zero and no more than EGP 1,000,000.", "INVALID_PRICE", 400)

    stock_value = payload.get("stock")
    if isinstance(stock_value, bool) or not str(stock_value).isdigit():
        raise ApiError("Stock must be a whole number of zero or more.", "INVALID_STOCK", 400)
    stock = int(stock_value)
    if stock > 1_000_000:
        raise ApiError("Stock is outside the supported range.", "INVALID_STOCK", 400)

    raw_images = payload.get("images")
    if not isinstance(raw_images, list) or len(raw_images) > 12:
        raise ApiError("Choose a main product image and up to 11 gallery images.", "INVALID_IMAGES", 400)
    images = []
    project_root = Path(current_app.root_path).parents[1]
    public_root = (project_root / "frontend" / "public").resolve()
    for raw_image in raw_images:
        image = str(raw_image or "").strip()
        if not image.startswith("/images/products/") or ".." in Path(image).parts:
            raise ApiError("Choose product images from the store image collections.", "INVALID_IMAGES", 400)
        image_file = (public_root / image.lstrip("/")).resolve()
        if not image_file.is_relative_to(public_root) or not image_file.is_file():
            raise ApiError("One of the selected product images could not be found.", "INVALID_IMAGES", 400)
        if image not in images:
            images.append(image)

    is_featured = payload.get("isFeatured", False)
    if not isinstance(is_featured, bool):
        raise ApiError("Featured must be true or false.", "INVALID_PRODUCT", 400)
    return {
        "name": name,
        "description": description,
        "price": price.quantize(Decimal("0.01")),
        "skin_type": skin_type,
        "key_ingredients": key_ingredients,
        "size": size,
        "category_name": category_name,
        "category_slug": category_slug,
        "stock": stock,
        "images": images,
        "is_featured": is_featured,
    }


def _apply_data(product, data):
    product.name = data["name"]
    product.description = data["description"]
    product.price = data["price"]
    product.skin_type = data["skin_type"]
    product.key_ingredients = data["key_ingredients"]
    product.size = data["size"]
    product.category = data["category"]
    product.is_featured = data["is_featured"]
    existing_images = {image.image_path: image for image in product.images}
    updated_images = []
    for index, path in enumerate(data["images"]):
        image = existing_images.pop(path, None) or ProductImage(image_path=path)
        image.alt_text = data["name"]
        image.is_primary = index == 0
        image.position = index
        updated_images.append(image)
    product.images[:] = updated_images


def _unique_slug(name, except_product_id=None):
    stem = _slugify(name)
    candidate = stem
    suffix = 2
    while True:
        product = repository.find_product_by_slug(candidate)
        if not product or product.id == except_product_id:
            return candidate
        candidate = f"{stem[:175]}-{suffix}"
        suffix += 1


def create_product(admin_id, payload):
    _admin(admin_id)
    data = _validated_payload(payload)
    try:
        data["category"] = repository.get_or_create_category(data["category_name"], data["category_slug"])
        product = Product(
            category=data["category"],
            name=data["name"],
            slug=_unique_slug(data["name"]),
            description=data["description"],
            price=data["price"],
            skin_type=data["skin_type"],
            key_ingredients=data["key_ingredients"],
            size=data["size"],
            stock_quantity=0,
            is_featured=data["is_featured"],
            is_active=True,
        )
        _apply_data(product, data)
        repository.add_product(product)
        if data["stock"]:
            product.stock_quantity = data["stock"]
            repository.add_inventory_movement(
                product_id=product.id,
                actor_id=admin_id,
                change=data["stock"],
                before=0,
                after=data["stock"],
                note=f"Initial stock set by administrator for {product.name}",
            )
        repository.commit()
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("The product could not be saved. Refresh the page and try again.", "PRODUCT_SAVE_FAILED", 409)
    return _serialize_admin_product(product)


def update_product(admin_id, slug, payload):
    _admin(admin_id)
    product = repository.find_admin_product(slug)
    if not product:
        raise ApiError("Product was not found.", "PRODUCT_NOT_FOUND", 404)
    data = _validated_payload(payload)
    old_stock = product.stock_quantity
    product.slug = _unique_slug(data["name"], except_product_id=product.id)
    try:
        data["category"] = repository.get_or_create_category(data["category_name"], data["category_slug"])
        _apply_data(product, data)
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("The product category could not be saved.", "INVALID_CATEGORY", 409)
    product.stock_quantity = data["stock"]
    difference = data["stock"] - old_stock
    try:
        if difference:
            repository.add_inventory_movement(
                product_id=product.id,
                actor_id=admin_id,
                change=difference,
                before=old_stock,
                after=data["stock"],
                note=f"Stock adjusted by administrator for {product.name}",
            )
        repository.commit()
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("The product could not be updated. Refresh the page and try again.", "PRODUCT_UPDATE_FAILED", 409)
    return _serialize_admin_product(product)


def deactivate_product(admin_id, slug):
    _admin(admin_id)
    product = repository.find_admin_product(slug)
    if not product:
        raise ApiError("Product was not found.", "PRODUCT_NOT_FOUND", 404)
    product.is_active = False
    try:
        repository.commit()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("The product could not be removed from the storefront.", "PRODUCT_DEACTIVATE_FAILED", 409)
    return {"slug": product.slug, "isActive": False}
