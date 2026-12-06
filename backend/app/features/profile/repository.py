"""Database operations for customer profiles."""

from app.extensions import db
from app.features.users.models import User


def find_user(user_id):
    return db.session.get(User, user_id)


def save_changes():
    db.session.commit()


def rollback():
    db.session.rollback()
