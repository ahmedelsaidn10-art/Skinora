"""Business rules for verified customer wishlists."""

from sqlalchemy.exc import SQLAlchemyError

from app.core.errors import ApiError
from app.features.wishlist import repository


def _get_customer(user_id):
    user = repository.find_user(user_id)
    if not user or not user.is_active or user.role != "customer":
        raise ApiError("Customer account was not found. Sign in again.", "ACCOUNT_NOT_FOUND", 404)
    if not user.is_email_verified:
        raise ApiError("Verify your email before using your wishlist.", "EMAIL_NOT_VERIFIED", 403)
    return user


def _serialize_item(item):
    product = item.product
    primary_image = next((image for image in product.images if image.is_primary), None)
    image = primary_image or (product.images[0] if product.images else None)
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
    }


def _list_for_user(user_id):
    items = [_serialize_item(item) for item in repository.list_items(user_id)]
    return {"items": items, "count": len(items)}


def list_wishlist(user_id):
    _get_customer(user_id)
    return _list_for_user(user_id)


def add_wishlist_item(user_id, payload):
    _get_customer(user_id)
    slug = str(payload.get("productSlug") or "").strip().lower()
    if not slug or len(slug) > 200:
        raise ApiError("Choose a valid product.", "INVALID_PRODUCT", 400)
    product = repository.find_active_product_by_slug(slug)
    if not product:
        raise ApiError("This product is not available.", "PRODUCT_NOT_FOUND", 404)
    if not repository.find_item(user_id, product.id):
        repository.add_item(user_id, product.id)
        try:
            repository.commit()
        except SQLAlchemyError:
            repository.rollback()
            raise ApiError("Could not save your wishlist right now. Please try again.", "WISHLIST_SAVE_FAILED", 503)
    return _list_for_user(user_id)


def remove_wishlist_item(user_id, slug):
    _get_customer(user_id)
    product = repository.find_active_product_by_slug(slug)
    if product:
        item = repository.find_item(user_id, product.id)
        if item:
            repository.delete_item(item)
            try:
                repository.commit()
            except SQLAlchemyError:
                repository.rollback()
                raise ApiError("Could not update your wishlist right now. Please try again.", "WISHLIST_SAVE_FAILED", 503)
    return _list_for_user(user_id)
