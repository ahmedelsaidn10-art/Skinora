"""Business rules for customer carts."""

from decimal import Decimal

from sqlalchemy.exc import SQLAlchemyError

from app.core.errors import ApiError
from app.features.cart import repository


def _get_customer(user_id):
    user = repository.find_user(user_id)
    if not user or not user.is_active or user.role != "customer":
        raise ApiError("Customer account was not found. Sign in again.", "ACCOUNT_NOT_FOUND", 404)
    if not user.is_email_verified:
        raise ApiError("Verify your email before using your cart.", "EMAIL_NOT_VERIFIED", 403)
    return user


def _serialize_item(item):
    product = item.product
    primary = next((image for image in product.images if image.is_primary), None)
    image = primary or (product.images[0] if product.images else None)
    return {
        "id": product.slug,
        "productId": product.id,
        "name": product.name,
        "price": float(product.price),
        "image": image.image_path if image else None,
        "type": product.category.name,
        "skinType": product.skin_type,
        "keyIngredients": product.key_ingredients,
        "size": product.size,
        "stock": product.stock_quantity,
        "quantity": item.quantity,
    }


def _list_for_user(user_id):
    items = [_serialize_item(item) for item in repository.list_items(user_id)]
    count = sum(item["quantity"] for item in items)
    subtotal = sum((Decimal(str(item["price"])) * item["quantity"] for item in items), Decimal("0.00"))
    return {"items": items, "count": count, "subtotal": float(subtotal)}


def list_cart(user_id):
    _get_customer(user_id)
    return _list_for_user(user_id)


def add_item(user_id, payload):
    _get_customer(user_id)
    slug = str(payload.get("productSlug") or "").strip().lower()
    try:
        quantity = int(payload.get("quantity", 1))
    except (TypeError, ValueError):
        raise ApiError("Enter a valid quantity.", "INVALID_QUANTITY", 400)
    if not slug or len(slug) > 200:
        raise ApiError("Choose a valid product.", "INVALID_PRODUCT", 400)
    if quantity < 1:
        raise ApiError("Quantity must be at least one.", "INVALID_QUANTITY", 400)
    product = repository.find_active_product_by_slug(slug)
    if not product:
        raise ApiError("This product is not available.", "PRODUCT_NOT_FOUND", 404)
    current = repository.find_item(user_id, product.id)
    next_quantity = (current.quantity if current else 0) + quantity
    if next_quantity > product.stock_quantity:
        raise ApiError(f"Only {product.stock_quantity} items are currently available.", "INSUFFICIENT_STOCK", 409)
    try:
        if current:
            current.quantity = next_quantity
        else:
            repository.add_item(user_id, product.id, quantity)
        repository.commit()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("Could not save your cart right now. Please try again.", "CART_SAVE_FAILED", 503)
    return _list_for_user(user_id)


def set_quantity(user_id, slug, payload):
    _get_customer(user_id)
    try:
        quantity = int(payload.get("quantity"))
    except (TypeError, ValueError):
        raise ApiError("Enter a valid quantity.", "INVALID_QUANTITY", 400)
    if quantity < 1:
        raise ApiError("Quantity must be at least one.", "INVALID_QUANTITY", 400)
    product = repository.find_active_product_by_slug(slug.strip().lower())
    if not product:
        raise ApiError("This product is not available.", "PRODUCT_NOT_FOUND", 404)
    if quantity > product.stock_quantity:
        raise ApiError(f"Only {product.stock_quantity} items are currently available.", "INSUFFICIENT_STOCK", 409)
    item = repository.find_item(user_id, product.id)
    if not item:
        raise ApiError("This product is not in your cart.", "CART_ITEM_NOT_FOUND", 404)
    try:
        item.quantity = quantity
        repository.commit()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("Could not update your cart right now. Please try again.", "CART_SAVE_FAILED", 503)
    return _list_for_user(user_id)


def remove_item(user_id, slug):
    _get_customer(user_id)
    product = repository.find_active_product_by_slug(slug.strip().lower())
    if product:
        item = repository.find_item(user_id, product.id)
        if item:
            repository.delete_item(item)
            try:
                repository.commit()
            except SQLAlchemyError:
                repository.rollback()
                raise ApiError("Could not update your cart right now. Please try again.", "CART_SAVE_FAILED", 503)
    return _list_for_user(user_id)


def clear_cart(user_id):
    _get_customer(user_id)
    try:
        repository.clear_items(user_id)
        repository.commit()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("Could not clear your cart right now. Please try again.", "CART_SAVE_FAILED", 503)
    return _list_for_user(user_id)
