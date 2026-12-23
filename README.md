# Fruit

**FreshCart** — A full-stack MERN online grocery ordering application built with **MongoDB, Express, React (Vite), and Node.js**, using plain CSS only (no UI component libraries).

## Project Structure

```text
.
├── backend/                     # Express + Mongoose REST API (port 5000)
│   ├── controllers/
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   └── orderController.js
│   ├── data/
│   │   └── freshcart-products.json  (24 seed products)
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Product.js
│   │   └── Order.js
│   ├── routes/
│   │   ├── productRoutes.js
│   │   ├── cartRoutes.js
│   │   └── orderRoutes.js
│   ├── seed.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── frontend/                    # React 18 + Vite + React Router v6 (Plain CSS)
│   ├── src/
│   │   ├── api/api.js
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   └── ProductCard.jsx
│   │   ├── context/CartContext.jsx
│   │   ├── pages/
│   │   │   ├── ShopPage.jsx
│   │   │   ├── CartPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── styles/index.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── .gitignore
└── README.md
```

## Features

- **Shop Screen (`/shop`)**
  - Category filter chips (`All`, `Fruits`, `Vegetables`, `Dairy`, `Bakery`)
  - Sort dropdown (`Price Low → High`, `Price High → Low`, `Name A → Z`)
  - 300ms debounced navbar search with stale-response cancellation (`AbortController`)
  - Stock tags (`Only N left` when stock ≤ 3, `Out of Stock` when stock = 0)
  - Inline quantity stepper capped at available stock
  - `Load More` pagination (`Showing X of Y products`, 8 per page)
  - Loading, empty (`No products found`), and error states with working retry

- **Cart Screen (`/cart`)**
  - `useReducer` + Context state persisted in `localStorage`
  - All pricing (`subtotal`, `deliveryFee`, `discount`, `total`, line totals) computed exclusively by `POST /api/cart/quote`
  - Coupon support (`FRESH10` — case-insensitive & trimmed, 10% off up to ₹100 when subtotal ≥ ₹300) with inline error messages and remove link
  - Automatic stock correction & inline warnings for out-of-stock / over-stock items
  - Order submission with spinner, duplicate-submit protection, `409` conflict handling, and confirmation page with order ID

- **Routing & 404**
  - `/` redirects to `/shop`
  - Unknown routes render a friendly 404 page with a link back to `/shop`

## API Endpoints

All error responses use `{ "message": "...", "errors": [...] }` via centralized error-handling middleware.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Query by `category`, `search`, `sort`, `page`, `limit`. Returns `{ items, total, page, pages }`. |
| `POST` | `/api/cart/quote` | Body `{ items: [{ productId, qty }], coupon? }`. Returns `{ lines, subtotal, deliveryFee, discount, total, coupon, issues }`. |
| `POST` | `/api/orders` | Re-prices from DB, performs atomic stock decrements with rollback on failure (`409`), creates Order snapshot (`201`). |

## Business Rules

- **Delivery Fee**: ₹40 if subtotal < ₹500, else Free (₹0) — evaluated on subtotal before discount.
- **Coupon `FRESH10`**: 10% off subtotal (`Math.round`), max ₹100 discount, requires subtotal ≥ ₹300. Invalid/ineligible coupons return `422`.
- **Atomic Stock Decrement**: `Product.findOneAndUpdate({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })`. If any line fails, earlier decrements are rolled back and `409` is returned with failing product IDs.

## Setup & Run

### 1. Backend (`backend/`)

```bash
cd backend
npm install
# Create .env from .env.example and set MONGO_URI
npm run seed
npm start
```

Runs on `http://localhost:5000`.

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`.
