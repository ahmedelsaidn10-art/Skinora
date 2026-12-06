"""Helpers for reading the signed-in customer from the HTTP-only auth cookie."""

import jwt
from flask import current_app, request

from app.core.errors import ApiError


def current_customer_id():
    token = request.cookies.get(current_app.config["AUTH_COOKIE_NAME"])
    if not token:
        raise ApiError("Sign in to use your customer account.", "AUTH_REQUIRED", 401)
    try:
        payload = jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])
        if payload.get("role") != "customer":
            raise ApiError("This action is only available to customer accounts.", "ROLE_NOT_ALLOWED", 403)
        return int(payload["sub"])
    except ApiError:
        raise
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise ApiError("Your session has expired. Sign in again.", "INVALID_SESSION", 401)


def current_admin_id():
    token = request.cookies.get(current_app.config["AUTH_COOKIE_NAME"])
    if not token:
        raise ApiError("Sign in with an administrator account.", "AUTH_REQUIRED", 401)
    try:
        payload = jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])
        if payload.get("role") != "admin":
            raise ApiError("This action is only available to administrators.", "ROLE_NOT_ALLOWED", 403)
        return int(payload["sub"])
    except ApiError:
        raise
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise ApiError("Your session has expired. Sign in again.", "INVALID_SESSION", 401)
