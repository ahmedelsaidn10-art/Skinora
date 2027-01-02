"""Request/response coordination for the products feature."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.products import service


def list_products(*, featured_only=False, filters=None):
    try:
        return success_response("Products loaded.", service.list_products(featured_only=featured_only, filters=filters))
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def get_product(slug):
    try:
        return success_response("Product loaded.", service.get_product(slug))
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def _run_admin(action, status_code=200):
    try:
        return success_response("Products loaded.", action(), status_code)
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def list_admin_images(admin_id):
    from app.features.products import admin_service
    try:
        return success_response("Product images loaded.", admin_service.list_images(admin_id))
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def list_admin_products(admin_id):
    from app.features.products import admin_service
    return _run_admin(lambda: admin_service.list_products(admin_id))


def get_admin_product(admin_id, slug):
    from app.features.products import admin_service
    return _run_admin(lambda: admin_service.get_product(admin_id, slug))


def create_admin_product(admin_id, payload):
    from app.features.products import admin_service
    return _run_admin(lambda: admin_service.create_product(admin_id, payload), 201)


def update_admin_product(admin_id, slug, payload):
    from app.features.products import admin_service
    return _run_admin(lambda: admin_service.update_product(admin_id, slug, payload))


def deactivate_admin_product(admin_id, slug):
    from app.features.products import admin_service
    return _run_admin(lambda: admin_service.deactivate_product(admin_id, slug))
