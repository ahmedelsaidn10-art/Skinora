"""Environment-driven application configuration."""

import os
from pathlib import Path

from sqlalchemy.engine import URL


def _frontend_origins():
    value = os.getenv("FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    return [origin.strip() for origin in value.split(",") if origin.strip()]


def _database_url():
    required = ("DB_HOST", "DB_USER", "DB_NAME")
    if not all(os.getenv(name) for name in required) or "DB_PASSWORD" not in os.environ:
        return None
    return URL.create(
        drivername="mysql+mysqlconnector",
        username=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        host=os.environ["DB_HOST"],
        port=int(os.getenv("DB_PORT", "3306")),
        database=os.environ["DB_NAME"],
    )


class Config:
    JSON_AS_ASCII = False
    FRONTEND_ORIGINS = _frontend_origins()
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
    AUTH_COOKIE_NAME = os.getenv("AUTH_COOKIE_NAME", "glowora_access")
    AUTH_COOKIE_SECURE = os.getenv("AUTH_COOKIE_SECURE", "false").lower() == "true"
    AUTH_COOKIE_HTTPONLY = True
    AUTH_COOKIE_SAMESITE = os.getenv("AUTH_COOKIE_SAMESITE", "Lax").capitalize()
    AUTH_COOKIE_MAX_AGE_SECONDS = int(os.getenv("AUTH_COOKIE_MAX_AGE_SECONDS", str(8 * 60 * 60)))
    SQLALCHEMY_DATABASE_URI = _database_url()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    DB_SSL_VERIFY = os.getenv("DB_SSL_VERIFY", "false").lower() == "true"
    DB_SSL_CA = os.getenv("DB_SSL_CA") or str(Path(__file__).resolve().parents[1] / "certs" / "isrgrootx1.pem")
    SQLALCHEMY_ENGINE_OPTIONS = {
        "pool_pre_ping": True,
        "pool_recycle": 300,
        # Pages can issue several independent API requests at once (products,
        # cart and wishlist). A single pooled connection serializes those requests.
        "pool_size": int(os.getenv("DB_POOL_SIZE", "5")),
        "max_overflow": int(os.getenv("DB_POOL_MAX_OVERFLOW", "5")),
        "connect_args": (
            {"ssl_verify_cert": True, "ssl_verify_identity": True, "ssl_ca": DB_SSL_CA}
            if DB_SSL_VERIFY else {}
        ),
    }

    MAIL_SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    MAIL_PORT = int(os.getenv("MAIL_PORT", "587"))
    MAIL_USE_TLS = os.getenv("MAIL_USE_TLS", "true").lower() == "true"
    MAIL_USE_SSL = os.getenv("MAIL_USE_SSL", "false").lower() == "true"
    MAIL_USERNAME = os.getenv("MAIL_USERNAME", "")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_DEFAULT_SENDER = os.getenv("MAIL_DEFAULT_SENDER", "")
    OTP_EXPIRY_MINUTES = int(os.getenv("OTP_EXPIRY_MINUTES", "10"))
    OTP_MAX_ATTEMPTS = int(os.getenv("OTP_MAX_ATTEMPTS", "5"))
    OTP_RESEND_COOLDOWN_SECONDS = int(os.getenv("OTP_RESEND_COOLDOWN_SECONDS", "60"))

