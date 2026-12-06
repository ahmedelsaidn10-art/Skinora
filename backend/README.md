# Skinora Backend

Flask API for the Skinora product store. Local settings are loaded from `backend/.env` by `server.py` and `index.py`. Keep real database and SMTP credentials in `.env` only.

## Database schema

SQLAlchemy models and Flask-Migrate revisions cover:

- `users` and `customer_profiles`
- `email_otps` (only a password-style hash of each code is stored)
- `categories`, `products`, and `product_images` (image paths point to static frontend files)
- `wishlist_items`
- `cart_items` (account-owned product quantities)
- `orders` and `order_items` (item names and prices are snapshotted)
- `inventory_movements` (stock audit trail)

The initial revision `c05b19bd5d00`, cart revision `20261205_cart`, and Skinora product-fields revision `20261206_skinora` are applied to the configured local `skinora_db` database. Order statuses are `pending`, `processing`, `shipped`, `delivered`, and `cancelled`. Payment is cash on delivery, with a fixed EGP 70 delivery fee.

## Customer email verification API

- `POST /api/v1/auth/register` creates an unverified customer and sends a six-digit email code.
- `POST /api/v1/auth/verify-otp` verifies the code and activates the account.
- `POST /api/v1/auth/resend-otp` sends a replacement code after the configured resend cooldown.

Codes expire after `OTP_EXPIRY_MINUTES` (10 by default), allow `OTP_MAX_ATTEMPTS` attempts (5 by default), and resend is limited by `OTP_RESEND_COOLDOWN_SECONDS` (60 by default). Passwords and OTPs are never stored as plain text. Successful verification does not create a login session; the customer signs in separately.

The SMTP settings in `.env` are required for actual email delivery. No email is sent during local smoke checks.

## Customer wishlist API

Wishlist data is stored in `wishlist_items` and linked to the signed-in customer and catalog products. All endpoints require a valid customer auth cookie and a verified email address:

- `GET /api/v1/wishlist` returns the customer's items and count.
- `POST /api/v1/wishlist/items` accepts `{ "productSlug": "amber-and-cedar" }` and adds an active catalog product (adding an existing item is safe).
- `DELETE /api/v1/wishlist/items/<product-slug>` removes an item.

The storefront reads and updates the wishlist through these endpoints; it no longer saves wishlist data in browser `localStorage`. Guests and unverified accounts are sent to sign in before using the wishlist.

## Administrator product catalog API

All administrator catalog routes require an active admin session cookie:

- `GET /api/v1/admin/products` lists active catalog products for the management page.
- `GET /api/v1/admin/products/<slug>` returns one active product for editing.
- `POST /api/v1/admin/products` creates a catalog product and records its opening stock movement.
- `PATCH /api/v1/admin/products/<slug>` updates product details and records any stock adjustment.
- `DELETE /api/v1/admin/products/<slug>` deactivates the product so it disappears from the storefront while historical order snapshots remain intact.

Product images are selected from static files under `frontend/public/images/products`; uploads are not part of this flow. Product additions and edits are now stored in MySQL and immediately affect the customer catalog.

## Customer cart API

Cart quantities are stored in `cart_items`, linked to a verified customer account and active catalog products. The frontend uses `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/<product_slug>`, `DELETE /api/v1/cart/items/<product_slug>`, and `DELETE /api/v1/cart`. Add and quantity changes are limited by current product stock.

## Customer order API

- `POST /api/v1/orders` creates an order from the signed-in customer's database cart and accepts only delivery name, phone, and address. The server calculates current catalog prices and the fixed EGP 70 fee, checks stock, records stock movements, deducts inventory, and clears the cart in one database transaction.
- `GET /api/v1/orders/<order_number>` returns an order only to its owner. The checkout confirmation page reads order data from this endpoint; it does not save orders or delivery details in browser storage.
- `GET /api/v1/orders` returns only the signed-in customer's orders.
- `POST /api/v1/orders/<order_number>/cancel` cancels an owned pending or processing order and restores its stock with an inventory movement in the same transaction.

## Storefront catalog API

- `GET /api/v1/products` returns all active products for the shop page.
- `GET /api/v1/products?featured=true` returns active products marked as featured for the home page.
- The shop endpoint accepts `q`, repeated `type`, `skin type`, and `color` values, `min_price`, `max_price`, and `sort` (`default`, `price-asc`, `price-desc`, or `newest`). Filtering, search, and ordering run in the database query.

- `GET /api/v1/products/<slug>` returns one active product with its full image gallery and details.

Responses include the product slug, EGP price, category, skin type, color, stock count, and image paths. The home, shop, and product-detail pages render from these database responses; they do not fall back to a frontend product catalog.

## Seed the current storefront catalog

The database is populated from `backend/seed_products.json` with nine products, three categories, and all 31 gallery image paths. Six products are marked as featured for the home page. To update the initial catalog data, edit that seed file and run this command from the backend directory:

```powershell
python seed_catalog.py
```

The seeder reads `backend/seed_products.json`, verifies that referenced image files exist, inserts missing products, and refreshes the featured flags for existing products.

## Local setup

1. Create the MySQL schema named in `.env` (currently `skinora_db`).
2. Fill in `DB_PASSWORD` and the SMTP sender credentials in `.env`.
3. Install packages: `pip install -r requirements.txt`.
4. Start the API: `python server.py`.
5. Run the frontend through Vite at the origin listed in `FRONTEND_ORIGINS`.

The API health endpoint is `/api/v1/health`.

## Database migrations

Create a revision after changing models:

```powershell
flask --app server db migrate -m "Describe the schema change"
```

Apply revisions:

```powershell
flask --app server db upgrade
```

Administrator login and the product and order management APIs are implemented. Customer management and dashboard summary APIs remain to be connected.
