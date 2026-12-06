"""Business rules for customer orders."""

import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.errors import ApiError
from app.features.inventory.models import InventoryMovement
from app.features.orders import repository
from app.features.orders.models import Order, OrderItem

SHIPPING_FEE = Decimal("70.00")


def _customer(user_id):
    customer = repository.find_customer(user_id)
    if not customer or not customer.is_active or customer.role != "customer":
        raise ApiError("Customer account was not found. Sign in again.", "ACCOUNT_NOT_FOUND", 404)
    if not customer.is_email_verified:
        raise ApiError("Verify your email before placing an order.", "EMAIL_NOT_VERIFIED", 403)
    return customer


def _serialize(order):
    items = []
    for item in order.items:
        image = None
        if item.product and item.product.images:
            primary = next((entry for entry in item.product.images if entry.is_primary), None)
            image = (primary or item.product.images[0]).image_path
        items.append({
            "id": item.product.slug if item.product else None,
            "name": item.product_name,
            "price": float(item.unit_price),
            "image": image or item.image_path,
            "quantity": item.quantity,
            "lineTotal": float(item.line_total),
        })
    return {
        "orderNumber": order.order_number,
        "createdAt": order.created_at.isoformat() if order.created_at else None,
        "status": order.status,
        "subtotal": float(order.subtotal),
        "shipping": float(order.shipping_fee),
        "total": float(order.total),
        "paymentMethod": "Cash on Delivery",
        "customer": {
            "fullName": order.delivery_name,
            "phone": order.delivery_phone,
            "address": order.delivery_address,
            "email": order.customer.email if order.customer else None,
        },
        "items": items,
    }


def create_order(user_id, payload):
    _customer(user_id)
    full_name = str(payload.get("fullName") or "").strip()
    phone = str(payload.get("phone") or "").strip()
    address = str(payload.get("address") or "").strip()
    if not full_name or len(full_name) > 160:
        raise ApiError("Enter a valid delivery name.", "INVALID_DELIVERY_NAME", 400)
    if not re.fullmatch(r"[+\d\s().-]{10,24}", phone) or len(re.sub(r"\D", "", phone)) not in range(10, 16):
        raise ApiError("Enter a valid delivery phone number.", "INVALID_DELIVERY_PHONE", 400)
    if not address or len(address) > 500:
        raise ApiError("Enter a valid delivery address.", "INVALID_DELIVERY_ADDRESS", 400)

    cart_items = repository.lock_cart_items(user_id)
    if not cart_items:
        raise ApiError("Your cart is empty.", "CART_EMPTY", 409)

    try:
        order_lines = []
        subtotal = Decimal("0.00")
        for cart_item in cart_items:
            product = repository.lock_product(cart_item.product_id)
            if not product or not product.is_active:
                raise ApiError("A product in your cart is no longer available. Review your cart.", "PRODUCT_UNAVAILABLE", 409)
            quantity = int(cart_item.quantity)
            if quantity < 1 or quantity > product.stock_quantity:
                raise ApiError(f"Only {product.stock_quantity} of {product.name} are currently available.", "INSUFFICIENT_STOCK", 409)
            unit_price = Decimal(product.price)
            line_total = unit_price * quantity
            subtotal += line_total
            order_lines.append((cart_item, product, quantity, unit_price, line_total))

        order = Order(
            order_number=f"GL-{uuid.uuid4().hex[:12].upper()}",
            customer_id=user_id,
            delivery_name=full_name,
            delivery_phone=phone,
            delivery_address=address,
            payment_method="cash_on_delivery",
            subtotal=subtotal,
            shipping_fee=SHIPPING_FEE,
            total=subtotal + SHIPPING_FEE,
            status="pending",
        )
        repository.add_order(order)
        repository.flush()

        for cart_item, product, quantity, unit_price, line_total in order_lines:
            before = product.stock_quantity
            product.stock_quantity = before - quantity
            repository.add_order_item(OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                image_path=next((image.image_path for image in product.images if image.is_primary), None),
                unit_price=unit_price,
                quantity=quantity,
                line_total=line_total,
            ))
            repository.add_inventory_movement(InventoryMovement(
                product_id=product.id,
                order_id=order.id,
                actor_user_id=user_id,
                movement_type="order_created",
                quantity_change=-quantity,
                quantity_before=before,
                quantity_after=product.stock_quantity,
                note=f"Stock deducted for order {order.order_number}",
            ))
        repository.clear_cart_items(cart_items)
        repository.commit()
        return _serialize(order)
    except ApiError:
        repository.rollback()
        raise
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("Could not place your order right now. Your cart is still available; please try again.", "ORDER_CREATE_FAILED", 503)


def get_order(user_id, order_number):
    _customer(user_id)
    order = repository.find_customer_order(user_id, order_number.strip().upper())
    if not order:
        raise ApiError("Order was not found.", "ORDER_NOT_FOUND", 404)
    return _serialize(order)


def list_orders(user_id):
    _customer(user_id)
    return {"items": [_serialize(order) for order in repository.list_customer_orders(user_id)]}


def cancel_order(user_id, order_number):
    _customer(user_id)
    order = repository.lock_customer_order(user_id, order_number.strip().upper())
    if not order:
        raise ApiError("Order was not found.", "ORDER_NOT_FOUND", 404)
    if order.status not in {"pending", "processing"}:
        raise ApiError("This order can no longer be cancelled.", "ORDER_NOT_CANCELLABLE", 409)

    try:
        for item in order.items:
            if not item.product:
                continue
            product = repository.lock_product(item.product_id)
            if not product:
                continue
            before = product.stock_quantity
            product.stock_quantity = before + item.quantity
            repository.add_inventory_movement(InventoryMovement(
                product_id=product.id,
                order_id=order.id,
                actor_user_id=user_id,
                movement_type="order_cancelled",
                quantity_change=item.quantity,
                quantity_before=before,
                quantity_after=product.stock_quantity,
                note=f"Stock restored after customer cancelled order {order.order_number}",
            ))
        order.status = "cancelled"
        order.cancelled_at = datetime.now(timezone.utc).replace(tzinfo=None)
        repository.commit()
        return _serialize(order)
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("Could not cancel this order right now. Please try again.", "ORDER_CANCEL_FAILED", 503)


def _admin(user_id):
    user = repository.find_admin(user_id)
    if not user or not user.is_active or user.role != "admin":
        raise ApiError("Administrator account was not found. Sign in again.", "ADMIN_NOT_FOUND", 404)


def list_all_orders(user_id):
    _admin(user_id)
    return {"items": [_serialize(order) for order in repository.list_all_orders()]}


def update_order_status(admin_id, order_number, status):
    _admin(admin_id)
    normalized = str(status or "").strip().lower()
    allowed = {"pending", "processing", "shipped", "delivered", "cancelled"}
    if normalized not in allowed:
        raise ApiError("Choose a valid order status.", "INVALID_ORDER_STATUS", 400)
    order = repository.lock_order(order_number.strip().upper())
    if not order:
        raise ApiError("Order was not found.", "ORDER_NOT_FOUND", 404)
    previous = order.status
    if previous == normalized:
        return _serialize(order)
    try:
        if previous != "cancelled" and normalized == "cancelled":
            for item in order.items:
                if not item.product:
                    continue
                product = repository.lock_product(item.product_id)
                if not product:
                    continue
                before = product.stock_quantity
                product.stock_quantity = before + item.quantity
                repository.add_inventory_movement(InventoryMovement(
                    product_id=product.id, order_id=order.id, actor_user_id=admin_id,
                    movement_type="order_cancelled", quantity_change=item.quantity,
                    quantity_before=before, quantity_after=product.stock_quantity,
                    note=f"Stock restored after order {order.order_number} was cancelled by admin",
                ))
        elif previous == "cancelled" and normalized != "cancelled":
            for item in order.items:
                if not item.product:
                    continue
                product = repository.lock_product(item.product_id)
                if not product or product.stock_quantity < item.quantity:
                    raise ApiError("There is not enough stock to reopen this order.", "INSUFFICIENT_STOCK", 409)
                before = product.stock_quantity
                product.stock_quantity = before - item.quantity
                repository.add_inventory_movement(InventoryMovement(
                    product_id=product.id, order_id=order.id, actor_user_id=admin_id,
                    movement_type="order_created", quantity_change=-item.quantity,
                    quantity_before=before, quantity_after=product.stock_quantity,
                    note=f"Stock deducted after order {order.order_number} was reopened",
                ))
        order.status = normalized
        order.cancelled_at = datetime.now(timezone.utc).replace(tzinfo=None) if normalized == "cancelled" else None
        repository.commit()
        return _serialize(order)
    except ApiError:
        repository.rollback()
        raise
    except (IntegrityError, SQLAlchemyError):
        repository.rollback()
        raise ApiError("Could not update order status. Please try again.", "ORDER_UPDATE_FAILED", 503)
