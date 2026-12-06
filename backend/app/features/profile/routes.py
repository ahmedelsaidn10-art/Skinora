"""Authenticated customer profile endpoints."""

from flask import Blueprint, request

from app.core.authentication import current_customer_id
from app.core.errors import ApiError
from app.core.responses import error_response
from app.features.profile import controller

profile_bp = Blueprint("profile", __name__, url_prefix="/api/v1/profile")


def _json_body():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return None
    return payload


@profile_bp.get("")
def get_profile():
    try:
        return controller.get_profile(current_customer_id())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


@profile_bp.patch("")
def update_profile():
    try:
        user_id = current_customer_id()
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.update_profile(user_id, payload)


@profile_bp.post("/password")
def change_password():
    try:
        user_id = current_customer_id()
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.change_password(user_id, payload)
