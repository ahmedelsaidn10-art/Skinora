"""HTTP routes for the products feature."""

from flask import Blueprint, request

from app.features.products import controller

products_bp = Blueprint("products", __name__, url_prefix="/api/v1/products")


@products_bp.get("")
def list_products():
    featured_only = request.args.get("featured", "").strip().lower() in {"1", "true", "yes"}
    filters = {
        "query": request.args.get("q"),
        "types": request.args.getlist("category"),
        "skin_types": request.args.getlist("skin_type"),
        "min_price": request.args.get("min_price"),
        "max_price": request.args.get("max_price"),
        "sort": request.args.get("sort", "default"),
        "page": request.args.get("page"),
    }
    return controller.list_products(featured_only=featured_only, filters=filters)


@products_bp.get("/<string:slug>")
def get_product(slug):
    return controller.get_product(slug.strip().lower())
