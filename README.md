# Fruit

**FreshCart** — A simple, clean MERN grocery app using **MongoDB, Express, React (Vite), Node.js, and Bootstrap 5**.
No Redux, no Context API, no extra UI or routing libraries.

## Project Structure

```text
.
├── backend/                     # Express + Mongoose API (port 5000)
│   ├── app.js                   # Main Express entry point
│   ├── models/
│   │   ├── Product.js
│   │   └── Order.js
│   ├── controllers/
│   │   ├── productController.js
│   │   ├── cartController.js
│   │   └── orderController.js
│   ├── routes/
│   │   ├── productRoutes.js
│   │   ├── cartRoutes.js
│   │   └── orderRoutes.js
│   ├── middleware/
│   │   └── errorHandler.js
│   ├── data/
│   │   └── freshcart-products.json
│   ├── seed.js
│   └── package.json
└── frontend/                    # Normal React + Bootstrap 5 (no Redux/Context)
    ├── index.html
    └── src/
        ├── App.jsx              # State (useState) + simple routing
        ├── main.jsx
        ├── api/api.js
        ├── components/
        │   ├── Navbar.jsx
        │   └── ProductCard.jsx
        ├── pages/
        │   ├── ShopPage.jsx
        │   ├── CartPage.jsx
        │   └── NotFoundPage.jsx
        └── styles/index.css
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/products` | Filter (`category`), search (`search`), sort (`sort`), paginate (`page`, `limit`). |
| `POST` | `/api/cart/quote` | Server-side totals (`subtotal`, `deliveryFee`, `discount`, `total`) + stock issues. |
| `POST` | `/api/orders` | Re-prices from DB, atomic stock decrement with rollback (`409`), creates Order (`201`). |

## Run Locally

### 1. Backend
```bash
cd backend
npm install
# Add MONGO_URI in .env
npm run seed
npm start
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
