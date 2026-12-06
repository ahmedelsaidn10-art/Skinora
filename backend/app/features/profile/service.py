"""Profile and password business rules."""

from sqlalchemy.exc import SQLAlchemyError
from werkzeug.security import check_password_hash, generate_password_hash

from app.core.errors import ApiError
from app.features.profile import repository


def _get_customer(user_id):
    user = repository.find_user(user_id)
    if not user or not user.is_active or user.role != "customer":
        raise ApiError("Customer account was not found. Sign in again.", "ACCOUNT_NOT_FOUND", 404)
    if not user.is_email_verified:
        raise ApiError("Verify your email before using your account.", "EMAIL_NOT_VERIFIED", 403)
    return user


def get_profile(user_id):
    user = _get_customer(user_id)
    profile = user.profile
    return {
        "id": user.id,
        "fullName": user.full_name,
        "email": user.email,
        "phone": profile.phone if profile else None,
        "address": profile.address if profile else None,
        "city": profile.city if profile else None,
        "governorate": profile.governorate if profile else None,
    }


def update_profile(user_id, payload):
    full_name = str(payload.get("fullName") or "").strip()
    if not full_name or len(full_name) > 160:
        raise ApiError("Enter a name between 1 and 160 characters.", "INVALID_NAME", 400)
    user = _get_customer(user_id)
    user.full_name = full_name
    try:
        repository.save_changes()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("Could not save your profile right now. Please try again.", "PROFILE_SAVE_FAILED", 503)
    return {"id": user.id, "fullName": user.full_name, "email": user.email}


def change_password(user_id, payload):
    current_password = str(payload.get("currentPassword") or "")
    new_password = str(payload.get("newPassword") or "")
    if not current_password:
        raise ApiError("Enter your current password.", "CURRENT_PASSWORD_REQUIRED", 400)
    if len(new_password) < 8 or not any(char.isdigit() for char in new_password):
        raise ApiError("Use at least 8 characters, including 1 number.", "WEAK_PASSWORD", 400)
    user = _get_customer(user_id)
    if not check_password_hash(user.password_hash, current_password):
        raise ApiError("Your current password is incorrect.", "CURRENT_PASSWORD_INCORRECT", 400)
    if check_password_hash(user.password_hash, new_password):
        raise ApiError("Choose a new password different from your current one.", "PASSWORD_UNCHANGED", 400)
    user.password_hash = generate_password_hash(new_password)
    try:
        repository.save_changes()
    except SQLAlchemyError:
        repository.rollback()
        raise ApiError("Could not update your password right now. Please try again.", "PASSWORD_UPDATE_FAILED", 503)
    return {"passwordUpdated": True}
