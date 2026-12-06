"""Replace candle-specific catalog fields with skincare attributes.

Revision ID: 20261206_skinora
Revises: 20261205_cart
Create Date: 2026-12-06
"""

from alembic import op
import sqlalchemy as sa


revision = "20261206_skinora"
down_revision = "20261205_cart"
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column(
        "products", "scent", new_column_name="skin_type",
        existing_type=sa.String(length=120), existing_nullable=True,
    )
    op.alter_column(
        "products", "color", new_column_name="key_ingredients",
        existing_type=sa.String(length=80), existing_nullable=True,
        type_=sa.String(length=255),
    )


def downgrade():
    op.alter_column(
        "products", "key_ingredients", new_column_name="color",
        existing_type=sa.String(length=255), existing_nullable=True,
        type_=sa.String(length=80),
    )
    op.alter_column(
        "products", "skin_type", new_column_name="scent",
        existing_type=sa.String(length=120), existing_nullable=True,
    )
