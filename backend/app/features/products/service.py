"""Business rules for the products feature."""

from decimal import Decimal, InvalidOperation

from app.core.errors import ApiError
from app.features.products import repository


def _serialize_editorial(product):
    """Editorial product-page content. Empty values are returned as-is so the
    storefront can skip the blocks the administrator has not filled in."""
    details = product.page_details if isinstance(product.page_details, dict) else {}
    formula = details.get("formula") if isinstance(details.get("formula"), dict) else {}
    routine = details.get("routine") if isinstance(details.get("routine"), dict) else {}
    return {
        "titleAccent": product.title_accent,
        "tagline": product.tagline,
        "stepBadge": product.step_badge,
        "authenticityNote": product.authenticity_note,
        "deliveryNote": product.delivery_note,
        "textureImage": product.texture_image,
        "actives": details.get("actives") or [],
        "profile": details.get("profile") or [],
        "routine": routine,
        "compatibility": details.get("compatibility") or [],
        "formula": formula,
        "layering": details.get("layering") or [],
        "inci": details.get("inci") or "",
        "deliveryInfo": details.get("deliveryInfo") or "",
        "storageNote": details.get("storageNote") or "",
    }


def _serialize_product(product):
    primary_image = next((image for image in product.images if image.is_primary), None)
    image = primary_image or (product.images[0] if product.images else None)
    return {
        "id": product.id,
        "slug": product.slug,
        "name": product.name,
        "description": product.description,
        "price": float(product.price),
        "skinType": product.skin_type,
        "keyIngredients": product.key_ingredients,
        "size": product.size,
        "stock": product.stock_quantity,
        "isFeatured": product.is_featured,
        "category": product.category.name,
        "categorySlug": product.category.slug,
        "image": image.image_path if image else None,
        "imageAlt": image.alt_text if image else product.name,
        "gallery": [
            {"image": item.image_path, "alt": item.alt_text or product.name}
            for item in product.images
        ],
        "createdAt": product.created_at.isoformat() if product.created_at else None,
        "editorial": _serialize_editorial(product),
    }


def _price_parameter(value, name):
    if value in (None, ""):
        return None
    try:
        price = Decimal(value)
    except (InvalidOperation, TypeError):
        raise ApiError(f"{name} must be a valid price.", "INVALID_FILTER", 400)
    if not price.is_finite() or price < 0 or price > 1_000_000:
        raise ApiError(f"{name} is outside the supported range.", "INVALID_FILTER", 400)
    return price


def list_products(*, featured_only=False, filters=None):
    filters = filters or {}
    query = str(filters.get("query") or "").strip()[:100]
    types = tuple(dict.fromkeys(str(value).strip().lower() for value in filters.get("types", ()) if value))
    skin_types = tuple(dict.fromkeys(str(value).strip().lower() for value in filters.get("skin_types", ()) if value))
    min_price = _price_parameter(filters.get("min_price"), "Minimum price")
    max_price = _price_parameter(filters.get("max_price"), "Maximum price")
    if min_price is not None and max_price is not None and min_price > max_price:
        raise ApiError("Minimum price cannot exceed maximum price.", "INVALID_FILTER", 400)
    sort = str(filters.get("sort") or "default").strip().lower()
    if sort not in {"default", "price-asc", "price-desc", "newest"}:
        raise ApiError("Choose a valid sort order.", "INVALID_FILTER", 400)

    page = None
    raw_page = filters.get("page")
    if raw_page not in (None, ""):
        try:
            page = int(raw_page)
        except (TypeError, ValueError):
            raise ApiError("Page must be a positive whole number.", "INVALID_PAGE", 400)
        if page < 1:
            raise ApiError("Page must be a positive whole number.", "INVALID_PAGE", 400)

    products, total_count = repository.list_active_products(
        featured_only=featured_only,
        query=query or None,
        types=types,
        skin_types=skin_types,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
        page=page,
        page_size=6,
    )
    items = [_serialize_product(product) for product in products]
    result = {"items": items, "count": total_count if total_count is not None else len(items)}
    if page is not None:
        result.update({
            "page": page,
            "pageSize": 6,
            "pageCount": (total_count + 5) // 6,
        })
    return result


def get_product(slug):
    product = repository.find_active_product(slug)
    if not product:
        raise ApiError("This product is not available.", "PRODUCT_NOT_FOUND", 404)
    return _serialize_product(product)
