import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import ShopPage from './pages/ShopPage';
import CartPage from './pages/CartPage';

const STORAGE_KEY = 'freshcart_cart_v1';

function loadSavedCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.items)) {
      return {
        items: saved.items.filter(
          (i) => i && typeof i.productId === 'string' && i.qty > 0
        ),
        coupon: typeof saved.coupon === 'string' ? saved.coupon : '',
      };
    }
  } catch {}
  return { items: [], coupon: '' };
}

export default function App() {
  const [path, setPath] = useState(
    window.location.pathname === '/' ? '/shop' : window.location.pathname
  );
  const [cart, setCart] = useState(() => loadSavedCart().items);
  const [coupon, setCoupon] = useState(() => loadSavedCart().coupon);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Keep URL synced for "/" -> "/shop" and browser back/forward
  useEffect(() => {
    if (window.location.pathname === '/') {
      window.history.replaceState({}, '', '/shop');
    }
    const onPop = () => {
      setPath(window.location.pathname === '/' ? '/shop' : window.location.pathname);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Save cart & coupon to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: cart, coupon }));
  }, [cart, coupon]);

  // Debounce navbar search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const navigate = (to) => {
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
    }
    setPath(to);
  };

  const addItem = (product) => {
    if (!product || product.stock <= 0) return;
    setCart((prev) => {
      const found = prev.find((i) => i.productId === product._id);
      if (found) {
        if (found.qty >= product.stock) return prev;
        return prev.map((i) =>
          i.productId === product._id
            ? { ...i, qty: i.qty + 1, stock: product.stock }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          qty: 1,
          name: product.name,
          category: product.category,
          unit: product.unit,
          price: product.price,
          stock: product.stock,
        },
      ];
    });
  };

  const updateQty = (productId, nextQty, stock) => {
    setCart((prev) => {
      if (nextQty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) => {
        if (i.productId !== productId) return i;
        const max = typeof stock === 'number' ? stock : i.stock;
        const qty = max > 0 ? Math.min(nextQty, max) : nextQty;
        return { ...i, qty, stock: max };
      });
    });
  };

  const syncMeta = (lines) => {
    setCart((prev) => {
      let changed = false;
      const byId = new Map(lines.map((l) => [l.productId, l]));
      const next = prev.map((i) => {
        const l = byId.get(i.productId);
        if (!l) return i;
        if (
          i.name === l.name &&
          i.category === l.category &&
          i.unit === l.unit &&
          i.price === l.price &&
          i.stock === l.stock
        ) {
          return i;
        }
        changed = true;
        return {
          ...i,
          name: l.name,
          category: l.category,
          unit: l.unit,
          price: l.price,
          stock: l.stock,
        };
      });
      return changed ? next : prev;
    });
  };

  const removeItem = (productId) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCoupon('');
  };

  return (
    <div className="min-vh-100 bg-page">
      <Navbar
        path={path}
        navigate={navigate}
        cartCount={cart.length}
        search={search}
        onSearch={(val) => {
          setSearch(val);
          if (path !== '/shop') navigate('/shop');
        }}
      />

      {path === '/shop' && (
        <ShopPage
          search={debouncedSearch}
          cart={cart}
          onAdd={addItem}
          onUpdateQty={updateQty}
        />
      )}

      {path === '/cart' && (
        <CartPage
          cart={cart}
          coupon={coupon}
          onSetCoupon={setCoupon}
          onUpdateQty={updateQty}
          onSyncMeta={syncMeta}
          onRemove={removeItem}
          onClearCart={clearCart}
          navigate={navigate}
        />
      )}

      {path !== '/shop' && path !== '/cart' && (
        <main className="container py-5">
          <div className="card text-center py-5 border">
            <div className="display-4 fw-bold brand-green mb-2">404</div>
            <h4 className="fw-semibold mb-2">Page not found</h4>
            <div>
              <button
                type="button"
                className="btn btn-brand text-white px-4 fw-semibold"
                onClick={() => navigate('/shop')}
              >
                Back to Shop
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
