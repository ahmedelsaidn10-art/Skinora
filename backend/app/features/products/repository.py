"""Database access for the products feature."""
"""Database access for the products feature."""

from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from app.extensions import db
from app.features.categories.models import Category
from app.features.products.models import Product
from app.features.inventory.models import InventoryMovement
from app.features.users.models import User


def list_active_products(*, featured_only=False, query=None, types=(), skin_types=(), min_price=None, max_price=None, sort="default", page=None, page_size=6):
    statement = (
        select(Product)
        .where(Product.is_active.is_(True))
        .options(selectinload(Product.category), selectinload(Product.images))
        .order_by(Product.id.asc())
    )
    if featured_only:
        statement = statement.where(Product.is_featured.is_(True))
    if query:
        term = f"%{query.strip()}%"
        statement = statement.where(or_(
            Product.name.ilike(term),
            Product.description.ilike(term),
            Product.skin_type.ilike(term),
            Product.key_ingredients.ilike(term),
            Product.category.has(Category.name.ilike(term)),
        ))

    category_slugs = set(types)
    if category_slugs:
        statement = statement.where(Product.category.has(Category.slug.in_(category_slugs)))

    if skin_types:
        statement = statement.where(or_(*(Product.skin_type.ilike(f"%{term}%") for term in skin_types)))
    if min_price is not None:
        statement = statement.where(Product.price >= min_price)
    if max_price is not None:
        statement = statement.where(Product.price <= max_price)

    if sort == "price-asc":
        statement = statement.order_by(None).order_by(Product.price.asc(), Product.id.asc())
    elif sort == "price-desc":
        statement = statement.order_by(None).order_by(Product.price.desc(), Product.id.asc())
    elif sort == "newest":
        statement = statement.order_by(None).order_by(Product.created_at.desc(), Product.id.desc())
    if page is None:
        return list(db.session.scalars(statement)), None

    count_statement = select(func.count()).select_from(statement.order_by(None).subquery())
    total_count = db.session.scalar(count_statement) or 0
    statement = statement.offset((page - 1) * page_size).limit(page_size)
    return list(db.session.scalars(statement)), total_count


def find_active_product(slug):
    statement = (
        select(Product)
        .where(Product.slug == slug, Product.is_active.is_(True))
        .options(selectinload(Product.category), selectinload(Product.images))
    )
    return db.session.scalar(statement)


def list_admin_products():
    statement = (
        select(Product)
        .where(Product.is_active.is_(True))
        .options(selectinload(Product.category), selectinload(Product.images))
        .order_by(Product.created_at.desc(), Product.id.desc())
    )
    return list(db.session.scalars(statement))


def find_admin_product(slug):
    statement = (
        select(Product)
        .where(Product.slug == slug, Product.is_active.is_(True))
        .options(selectinload(Product.category), selectinload(Product.images))
    )
    return db.session.scalar(statement)


def find_product_by_slug(slug):
    return db.session.scalar(select(Product).where(Product.slug == slug))


def find_category(slug):
    return db.session.scalar(select(Category).where(Category.slug == slug, Category.is_active.is_(True)))


def get_or_create_category(name, slug):
    category = find_category(slug)
    if category:
        return category
    category = Category(name=name, slug=slug, description=f"{name} skincare products.")
    db.session.add(category)
    db.session.flush()
    return category


def add_product(product):
    db.session.add(product)
    db.session.flush()


def add_inventory_movement(*, product_id, actor_id, change, before, after, note):
    db.session.add(InventoryMovement(
        product_id=product_id,
        actor_user_id=actor_id,
        movement_type="admin_adjustment",
        quantity_change=change,
        quantity_before=before,
        quantity_after=after,
        note=note,
    ))


def find_admin(user_id):
    return db.session.get(User, user_id)


def commit():
    db.session.commit()


def rollback():
    db.session.rollback()
