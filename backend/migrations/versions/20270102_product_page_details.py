"""Add editorial product-page fields to products.

Revision ID: 20270102_page
Revises: 20261206_skinora
Create Date: 2026-12-31
"""

from alembic import op
import sqlalchemy as sa


revision = "20270102_page"
down_revision = "20261206_skinora"
branch_labels = None
depends_on = None


COLUMNS = (
    ("title_accent", sa.String(length=120)),
    ("tagline", sa.String(length=400)),
    ("step_badge", sa.String(length=160)),
    ("authenticity_note", sa.String(length=160)),
    ("delivery_note", sa.String(length=160)),
    ("texture_image", sa.String(length=500)),
)


def upgrade():
    for name, column_type in COLUMNS:
        op.add_column("products", sa.Column(name, column_type, nullable=True))
    op.add_column("products", sa.Column("page_details", sa.JSON(), nullable=True))


def downgrade():
    op.drop_column("products", "page_details")
    for name, _ in COLUMNS:
        op.drop_column("products", name)
