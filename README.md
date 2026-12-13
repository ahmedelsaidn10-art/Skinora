# Skinora — Skincare Store

## Project Overview

Skinora is a skincare store with a customer storefront and an admin panel. The Flask REST API on MySQL owns the catalog, accounts, wishlist, cart and orders; the front end is a Vite multi-page build in plain JavaScript with Tailwind CSS. Both halves live in this repository.

## Features

- A catalog of 15 skincare products, searchable by keyword and filterable by skin type and price.
- Product pages with images, description and live stock.
- Accounts created with a six-digit code sent by email, stored hashed with an expiry, attempt limits and a resend cooldown.
- A wishlist and a cart owned by the account, with quantities capped at available stock.
- Cash-on-delivery checkout: prices are recalculated on the server, stock is deducted in a single transaction, and an order is readable only by its owner.
- My Orders and a profile page for the customer.
- An admin panel with a dashboard, product management, order statuses, customers and an inventory movement trail.

## Technologies Used

| Layer | Technology |
| --- | --- |
| Front end | HTML5, CSS3, JavaScript ES modules, Tailwind CSS 4, Vite 8, 18 pages |
| Back end | Python, Flask, SQLAlchemy, Flask-Migrate, PyMySQL |
| Database | MySQL, TiDB Cloud when hosted |
| Authentication | JWT in an HttpOnly cookie, email OTP verification, role checks for the admin routes |

## Screenshots

![Skinora storefront home page](https://res.cloudinary.com/dvjdwxxv/image/upload/v1797115694/portfolio/projects/covers/fiwzqouus10nhnfcq5em.png)

![Skinora shop page with skin-type and price filters](https://res.cloudinary.com/dvjdwxxv/image/upload/v1797115696/portfolio/projects/gallery/lq9gyuhhcidz1uf4i21d.png)

## Live Demo

- Web app: https://skinora-2zjt.vercel.app

Payment is cash on delivery with a fixed EGP 70 delivery fee; no card data is handled anywhere in the app.

## Installation and Setup

Prerequisites: Node.js 20 or newer, Python 3.12, and a running MySQL server.

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python seed_catalog.py
python server.py
```

Set the database, JWT secret and SMTP values in `.env` before starting. `seed_catalog.py` loads the 15 products. The API answers on `http://127.0.0.1:5000`.

Front end, in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The front end calls `http://127.0.0.1:5000/api/v1` by default; set `VITE_API_BASE_URL` to point at another API origin.

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── core/          security, authentication, permissions, mailer, responses, errors
│   │   └── features/      auth, customers, categories, products, inventory,
│   │                      wishlist, cart, orders, dashboard, profile, users
│   ├── migrations/        Alembic revisions
│   ├── seed_catalog.py    loads the 15 products
│   └── server.py          local entry point
└── frontend/
    ├── pages/customer/    shop, product, cart, wishlist, checkout, order confirmation,
    │                      my orders, login, register, verify OTP, profile
    ├── pages/admin/       login, dashboard, products, product form, orders, customers
    └── src/
        ├── js/components/ customer and admin components, modal, toast, loader
        ├── js/pages/      one module per page
        ├── js/services/   API and feature services
        └── css/           Tailwind entry and styles
```

## Author

**Ahmed Elsayed** — Full-Stack Web Developer

- Portfolio: https://ahmed-portfolio-alpha-dusky.vercel.app
- GitHub: https://github.com/ahmedelsaidn10-art
