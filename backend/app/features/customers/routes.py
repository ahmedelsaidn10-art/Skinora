"""Public customer routes (none currently)."""

from flask import Blueprint

customers_bp = Blueprint("customers", __name__, url_prefix="/api/v1/customers")
