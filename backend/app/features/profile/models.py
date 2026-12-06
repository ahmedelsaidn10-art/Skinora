"""Customer profile and default delivery information."""

from app.extensions import db


class CustomerProfile(db.Model):
    __tablename__ = "customer_profiles"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    phone = db.Column(db.String(32), nullable=True)
    address = db.Column(db.String(500), nullable=True)
    city = db.Column(db.String(100), nullable=True)
    governorate = db.Column(db.String(100), nullable=True)

    user = db.relationship("User", back_populates="profile")
