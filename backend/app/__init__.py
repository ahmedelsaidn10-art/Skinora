"""Skinora Flask application factory."""

from flask import Flask

from app.config import Config
from app.extensions import cors, db, migrate
from app.features.auth.routes import auth_bp
from app.features.categories.routes import categories_bp
from app.features.cart.routes import cart_bp
from app.features.customers.routes import customers_bp
from app.features.customers.admin_routes import admin_customers_bp
from app.features.dashboard.routes import dashboard_bp
from app.features.inventory.routes import inventory_bp
from app.features.orders.routes import orders_bp
from app.features.orders.admin_routes import admin_orders_bp
from app.features.products.routes import products_bp
from app.features.products.admin_routes import admin_products_bp
from app.features.profile.routes import profile_bp
from app.features.users.routes import users_bp
from app.features.wishlist.routes import wishlist_bp


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["FRONTEND_ORIGINS"]}},
        supports_credentials=True,
    )
    from app import models as _models  # noqa: F401

    if app.config.get("SQLALCHEMY_DATABASE_URI"):
        db.init_app(app)
        migrate.init_app(app, db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(profile_bp)
    app.register_blueprint(categories_bp)
    app.register_blueprint(cart_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(admin_products_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(admin_orders_bp)
    app.register_blueprint(customers_bp)
    app.register_blueprint(admin_customers_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(wishlist_bp)

    @app.get("/api/v1/health")
    def health_check():
        return {"success": True, "message": "API is healthy.", "data": {"status": "ok"}}, 200

    return app

