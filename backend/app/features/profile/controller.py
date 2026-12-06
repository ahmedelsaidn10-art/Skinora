"""HTTP response coordination for profile actions."""

from app.core.errors import ApiError
from app.core.responses import error_response, success_response
from app.features.profile import service


def _run(message, action):
    try:
        return success_response(message, action())
    except ApiError as exc:
        return error_response(exc.message, exc.code, exc.status_code)


def get_profile(user_id):
    return _run("Profile loaded.", lambda: service.get_profile(user_id))


def update_profile(user_id, payload):
    return _run("Profile updated successfully.", lambda: service.update_profile(user_id, payload))


def change_password(user_id, payload):
    return _run("Password updated successfully.", lambda: service.change_password(user_id, payload))
