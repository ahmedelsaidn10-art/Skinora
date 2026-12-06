"""HTTP routes for customer registration and email verification."""

from flask import Blueprint, request

from app.core.responses import error_response
from app.features.auth import controller

auth_bp = Blueprint("auth", __name__, url_prefix="/api/v1/auth")


def _json_body():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return None
    return payload


@auth_bp.post("/register")
def register():
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.register(payload)


@auth_bp.post("/verify-otp")
def verify_otp():
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.verify(payload)


@auth_bp.post("/resend-otp")
def resend_otp():
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.resend(payload)


@auth_bp.post("/login")
def customer_login():
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.login(payload, "customer")


@auth_bp.post("/admin/login")
def admin_login():
    payload = _json_body()
    if payload is None:
        return error_response("Send a JSON request body.", "INVALID_REQUEST", 400)
    return controller.login(payload, "admin")


@auth_bp.post("/logout")
def logout():
    return controller.logout()
