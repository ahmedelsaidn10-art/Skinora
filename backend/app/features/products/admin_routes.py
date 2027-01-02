"""Administrator product catalog endpoints."""

from flask import Blueprint, request

from app.core.authentication import current_admin_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.products import controller

admin_products_bp = Blueprint("admin_products", __name__, url_prefix="/api/v1/admin/products")


def _authenticated(action):
    try:
        return action(current_admin_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@admin_products_bp.get("")
def list_products():
    return _authenticated(controller.list_admin_products)


@admin_products_bp.post("")
def create_product():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _authenticated(lambda admin_id: controller.create_admin_product(admin_id, payload))


@admin_products_bp.get("/images")
def list_images():
    return _authenticated(controller.list_admin_images)


@admin_products_bp.get("/<string:slug>")
def get_product(slug):
    return _authenticated(lambda admin_id: controller.get_admin_product(admin_id, slug.strip().lower()))


@admin_products_bp.patch("/<string:slug>")
def update_product(slug):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return _authenticated(lambda admin_id: controller.update_admin_product(admin_id, slug.strip().lower(), payload))


@admin_products_bp.delete("/<string:slug>")
def deactivate_product(slug):
    return _authenticated(lambda admin_id: controller.deactivate_admin_product(admin_id, slug.strip().lower()))
