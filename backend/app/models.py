"""Import all mapped classes so Flask-Migrate sees the complete metadata."""

from app.features.auth.models import EmailOTP
from app.features.categories.models import Category
from app.features.cart.models import CartItem
from app.features.inventory.models import InventoryMovement
from app.features.orders.models import Order, OrderItem
from app.features.products.models import Product, ProductImage
from app.features.profile.models import CustomerProfile
from app.features.users.models import User
from app.features.wishlist.models import WishlistItem

__all__ = [
    "Category",
    "CartItem",
    "CustomerProfile",
    "EmailOTP",
    "InventoryMovement",
    "Order",
    "OrderItem",
    "Product",
    "ProductImage",
    "User",
    "WishlistItem",
]
