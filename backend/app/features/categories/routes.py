"""HTTP routes for the categories feature."""

from flask import Blueprint

categories_bp = Blueprint("categories", __name__, url_prefix="/api/v1/categories")
