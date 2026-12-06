"""Customer registration and email OTP business rules."""

import re
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from flask import current_app
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.security import check_password_hash, generate_password_hash

from app.core.errors import ApiError
from app.core.mailer import send_verification_code
from app.extensions import db
from app.features.auth.models import EmailOTP
from app.features.auth import repository
from app.features.profile.models import CustomerProfile
from app.features.users.models import User

EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PASSWORD_PATTERN = re.compile(r"^(?=.*\d).{8,}$")
OTP_PATTERN = re.compile(r"^\d{6}$")


def _normalized_email(value):
    return str(value or "").strip().casefold()


def authenticate_user(payload, expected_role):
    email = _normalized_email(payload.get("email"))
    password = str(payload.get("password") or "")
    account_label = "customer" if expected_role == "customer" else "administrator"
    if len(email) > 255 or not EMAIL_PATTERN.fullmatch(email) or not password:
        raise ApiError("Enter a valid email and password.", "INVALID_CREDENTIALS", 400)

    user = repository.find_user_by_email(email)
    if not user:
        current_app.logger.warning("Login rejected: no account matched the submitted email (role=%s).", expected_role)
        if current_app.debug:
            raise ApiError(
                f"No {account_label} account matches this email. Use the email registered for this account.",
                "ACCOUNT_NOT_FOUND",
                404,
            )
        raise ApiError("Email or password is incorrect.", "INVALID_CREDENTIALS", 401)
    if not check_password_hash(user.password_hash, password):
        current_app.logger.warning("Login rejected: password verification failed (role=%s).", expected_role)
        if current_app.debug:
            raise ApiError(
                f"The password does not match this {account_label} account. Use the password set for this account.",
                "INVALID_PASSWORD",
                401,
            )
        raise ApiError("Email or password is incorrect.", "INVALID_CREDENTIALS", 401)
    if user.role != expected_role:
        raise ApiError("This account cannot sign in here.", "ROLE_NOT_ALLOWED", 403)
    if not user.is_active:
        raise ApiError("This account is inactive. Contact the store administrator.", "ACCOUNT_INACTIVE", 403)
    if not user.is_email_verified:
        raise ApiError("Verify your email before signing in.", "EMAIL_NOT_VERIFIED", 403)

    secret = current_app.config.get("JWT_SECRET_KEY", "")
    if len(secret) < 32:
        current_app.logger.error("JWT_SECRET_KEY is missing or too short; refusing to issue a token.")
        raise ApiError("Sign in is temporarily unavailable. Contact support.", "AUTH_NOT_CONFIGURED", 503)

    issued_at = datetime.now(timezone.utc)
    lifetime = current_app.config["AUTH_COOKIE_MAX_AGE_SECONDS"]
    token = jwt.encode(
        {
            "sub": str(user.id),
            "role": user.role,
            "iat": issued_at,
            "exp": issued_at + timedelta(seconds=lifetime),
        },
        secret,
        algorithm="HS256",
    )
    return {
        "token": token,
        "user": {"id": user.id, "fullName": user.full_name, "email": user.email, "role": user.role},
        "rememberMe": bool(payload.get("rememberMe", True)),
    }


def _validate_registration(full_name, email, password):
    full_name = str(full_name or "").strip()
    email = _normalized_email(email)
    password = str(password or "")
    if not full_name or len(full_name) > 160:
        raise ApiError("Enter a name no longer than 160 characters.", "INVALID_NAME", 400)
    if len(email) > 255 or not EMAIL_PATTERN.fullmatch(email):
        raise ApiError("Enter a valid email address.", "INVALID_EMAIL", 400)
    if not PASSWORD_PATTERN.fullmatch(password):
        raise ApiError("Use at least 8 characters, including 1 number.", "WEAK_PASSWORD", 400)
    return full_name, email, password


def _create_otp(user, now):
    repository.consume_open_otps(user.id, now)
    code = f"{secrets.randbelow(1_000_000):06d}"
    otp = EmailOTP(
        user_id=user.id,
        code_hash=generate_password_hash(code),
        expires_at=now + timedelta(minutes=current_app.config["OTP_EXPIRY_MINUTES"]),
    )
    db.session.add(otp)
    return code


def _commit_and_email(user, code):
    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        raise
    try:
        send_verification_code(current_app.config, user.email, code)
        current_app.logger.info("Verification message accepted by SMTP relay.")
    except Exception as exc:
        smtp_code = getattr(exc, "smtp_code", None)
        current_app.logger.warning(
            "Skinora verification email delivery failed (%s, smtp_code=%s).",
            type(exc).__name__,
            smtp_code,
        )
        raise ApiError(
            "Your account was saved, but we could not send the verification email. Try resending the code.",
            "EMAIL_DELIVERY_FAILED",
            503,
        ) from exc


def register_customer(payload):
    full_name, email, password = _validate_registration(
        payload.get("fullName"), payload.get("email"), payload.get("password")
    )
    if not current_app.config.get("SQLALCHEMY_DATABASE_URI"):
        raise ApiError("The database is not configured.", "DATABASE_UNAVAILABLE", 503)
    user = repository.find_user_by_email(email)
    if user:
        if user.is_email_verified:
            raise ApiError("An account with this email already exists. Sign in instead.", "EMAIL_REGISTERED", 409)
        raise ApiError("This email already has a pending account. Continue to email verification or request a new code.", "EMAIL_NOT_VERIFIED", 409)

    user = User(full_name=full_name, email=email, password_hash=generate_password_hash(password), role="customer")
    now = datetime.utcnow()
    try:
        db.session.add(user)
        db.session.flush()
        db.session.add(CustomerProfile(user_id=user.id))
        code = _create_otp(user, now)
    except SQLAlchemyError:
        db.session.rollback()
        raise
    _commit_and_email(user, code)
    return {"email": user.email, "expiresInSeconds": current_app.config["OTP_EXPIRY_MINUTES"] * 60}


def verify_email(email_value, code_value):
    email = _normalized_email(email_value)
    code = str(code_value or "").strip()
    if len(email) > 255 or not EMAIL_PATTERN.fullmatch(email):
        raise ApiError("Enter a valid email address.", "INVALID_EMAIL", 400)
    if not OTP_PATTERN.fullmatch(code):
        raise ApiError("Enter the 6-digit verification code.", "INVALID_OTP_FORMAT", 400)

    user = repository.find_user_by_email(email)
    if not user:
        raise ApiError("The account or verification code could not be found.", "OTP_NOT_FOUND", 404)
    if user.is_email_verified:
        return {"email": user.email, "verified": True}

    now = datetime.utcnow()
    otp = repository.latest_otp(user.id, lock=True)
    if not otp or otp.consumed_at is not None:
        raise ApiError("No active code was found. Request a new code.", "OTP_NOT_FOUND", 400)
    if otp.expires_at <= now:
        raise ApiError("This code has expired. Request a new one.", "OTP_EXPIRED", 400)
    if otp.attempts >= current_app.config["OTP_MAX_ATTEMPTS"]:
        raise ApiError("Too many incorrect attempts. Request a new code.", "OTP_ATTEMPTS_EXCEEDED", 429)

    if not check_password_hash(otp.code_hash, code):
        otp.attempts += 1
        attempts_left = max(0, current_app.config["OTP_MAX_ATTEMPTS"] - otp.attempts)
        db.session.commit()
        if attempts_left == 0:
            raise ApiError("Too many incorrect attempts. Request a new code.", "OTP_ATTEMPTS_EXCEEDED", 429)
        raise ApiError(f"That code is incorrect. {attempts_left} attempts left.", "OTP_INCORRECT", 400)

    otp.consumed_at = now
    user.is_email_verified = True
    db.session.commit()
    return {"email": user.email, "verified": True}


def resend_verification_code(email_value):
    email = _normalized_email(email_value)
    if len(email) > 255 or not EMAIL_PATTERN.fullmatch(email):
        raise ApiError("Enter a valid email address.", "INVALID_EMAIL", 400)
    user = repository.find_user_by_email(email)
    if not user:
        raise ApiError("No account was found for this email.", "ACCOUNT_NOT_FOUND", 404)
    if user.is_email_verified:
        raise ApiError("This email is already verified. You can sign in.", "EMAIL_ALREADY_VERIFIED", 409)

    now = datetime.utcnow()
    latest = repository.latest_otp(user.id, lock=True)
    cooldown = current_app.config["OTP_RESEND_COOLDOWN_SECONDS"]
    age_seconds = repository.latest_otp_age_seconds(user.id, latest, now)
    if age_seconds is not None and age_seconds < cooldown:
        seconds_left = max(1, cooldown - max(0, int(age_seconds)))
        raise ApiError(f"Please wait {seconds_left} seconds before requesting another code.", "OTP_RESEND_TOO_SOON", 429)

    try:
        code = _create_otp(user, now)
    except SQLAlchemyError:
        db.session.rollback()
        raise
    _commit_and_email(user, code)
    return {"email": user.email, "expiresInSeconds": current_app.config["OTP_EXPIRY_MINUTES"] * 60}

