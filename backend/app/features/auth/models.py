"""Email verification code records. Only a one-way code hash is stored."""

from sqlalchemy import func

from app.extensions import db


class EmailOTP(db.Model):
    __tablename__ = "email_otps"
    __table_args__ = (db.Index("ix_email_otps_user_expiry", "user_id", "expires_at"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    code_hash = db.Column(db.String(255), nullable=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    attempts = db.Column(db.SmallInteger, nullable=False, default=0, server_default="0")
    consumed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, server_default=func.current_timestamp())

    user = db.relationship("User")
