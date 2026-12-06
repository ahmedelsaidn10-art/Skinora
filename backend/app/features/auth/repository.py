"""Database access for customer registration and email verification."""

from sqlalchemy import func, select, text

from app.extensions import db
from app.features.auth.models import EmailOTP
from app.features.users.models import User


def find_user_by_email(email):
    return db.session.scalar(select(User).where(User.email == email))


def latest_otp(user_id, lock=False):
    statement = select(EmailOTP).where(EmailOTP.user_id == user_id).order_by(EmailOTP.created_at.desc(), EmailOTP.id.desc()).limit(1)
    if lock:
        statement = statement.with_for_update()
    return db.session.scalar(statement)


def latest_otp_age_seconds(user_id, latest, now):
    """Return OTP age using the database clock when available.

    MySQL's CURRENT_TIMESTAMP uses the server's local timezone, while Python's
    datetime.utcnow() is UTC. Comparing those naive values directly can make a
    valid resend look like it is hours too early.
    """
    if not latest:
        return None
    dialect = db.session.get_bind().dialect.name
    if dialect == "mysql":
        return db.session.scalar(
            select(func.timestampdiff(text("SECOND"), EmailOTP.created_at, func.current_timestamp())).where(
                EmailOTP.id == latest.id
            )
        )
    return int((now - latest.created_at).total_seconds())


def consume_open_otps(user_id, consumed_at):
    records = db.session.scalars(
        select(EmailOTP).where(EmailOTP.user_id == user_id, EmailOTP.consumed_at.is_(None)).with_for_update()
    )
    for record in records:
        record.consumed_at = consumed_at
