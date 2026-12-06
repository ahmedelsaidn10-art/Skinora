"""Request/response coordination for the auth feature."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.auth import service
from flask import current_app


def _run(action):
    try:
        return action()
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def register(payload):
    result = _run(lambda: service.register_customer(payload))
    if isinstance(result, tuple):
        return result
    return success_response("Account created. Check your email for the verification code.", result, 201)


def verify(payload):
    result = _run(lambda: service.verify_email(payload.get("email"), payload.get("code")))
    if isinstance(result, tuple):
        return result
    return success_response("Email verified. You can now sign in.", result)


def resend(payload):
    result = _run(lambda: service.resend_verification_code(payload.get("email")))
    if isinstance(result, tuple):
        return result
    return success_response("A new verification code has been sent.", result)


def login(payload, expected_role):
    result = _run(lambda: service.authenticate_user(payload, expected_role))
    if isinstance(result, tuple):
        return result

    token = result.pop("token")
    remember_me = result.pop("rememberMe")
    response, status = success_response("Signed in successfully.", result)
    response.set_cookie(
        current_app.config["AUTH_COOKIE_NAME"],
        token,
        max_age=current_app.config["AUTH_COOKIE_MAX_AGE_SECONDS"] if remember_me else None,
        httponly=True,
        secure=current_app.config["AUTH_COOKIE_SECURE"],
        samesite=current_app.config["AUTH_COOKIE_SAMESITE"],
        path="/",
    )
    return response, status


def logout():
    response, status = success_response("Signed out successfully.")
    response.delete_cookie(
        current_app.config["AUTH_COOKIE_NAME"],
        path="/",
        httponly=True,
        secure=current_app.config["AUTH_COOKIE_SECURE"],
        samesite=current_app.config["AUTH_COOKIE_SAMESITE"],
    )
    return response, status
