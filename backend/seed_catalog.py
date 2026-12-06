"""Idempotently load the starter Skinora skincare catalog from seed_products.json."""

import json
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(override=True)

from app import create_app
from app.extensions import db
from app.features.products.admin_service import create_product
from app.features.products.models import Product
from app.features.users.models import User


app = create_app()
CATALOG_PATH = Path(__file__).with_name("seed_products.json")


if __name__ == "__main__":
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    with app.app_context():
        admin = User.query.filter_by(role="admin", is_active=True).order_by(User.id).first()
        if not admin:
            raise SystemExit("No active administrator exists; sign in or create one before seeding products.")

        added = 0
        skipped = 0
        for product_data in catalog:
            if Product.query.filter_by(name=product_data["name"]).first():
                skipped += 1
                continue
            create_product(admin.id, product_data)
            added += 1

        print(f"Catalog import complete: {added} added, {skipped} already present, {len(catalog)} configured.")
