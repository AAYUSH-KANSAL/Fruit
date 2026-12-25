import { useEffect, useRef, useState } from 'react';
import { fetchProducts } from '../api/api';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Fruits', 'Vegetables', 'Dairy', 'Bakery'];

export default function ShopPage({ search, cart, onAdd, onUpdateQty }) {
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('price_asc');
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const reqIdRef = useRef(0);

  useEffect(() => {
    setPage(1);
  }, [category, sort, search]);

  useEffect(() => {
    const id = ++reqIdRef.current;
    const controller = new AbortController();

    page === 1 ? setLoading(true) : setLoadingMore(true);
    setError('');

    fetchProducts({ category, search, sort, page, limit: 8 }, controller.signal)
      .then((data) => {
        if (id !== reqIdRef.current) return;
        setProducts((prev) => {
          if (page === 1) return data.items || [];
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...(data.items || []).filter((p) => !seen.has(p._id))];
        });
        setTotal(data.total || 0);
      })
      .catch((err) => {
        if (err.name === 'AbortError' || id !== reqIdRef.current) return;
        setError(err.message || 'Failed to load products.');
      })
      .finally(() => {
        if (id === reqIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      });

    return () => controller.abort();
  }, [category, sort, search, page, retry]);

  const getQty = (id) => {
    const item = cart.find((i) => i.productId === id);
    return item ? item.qty : 0;
  };

  return (
    <main className="container py-4">
      <div className="mb-4">
        <h1 className="fw-bold fs-2 mb-1">Fresh groceries, delivered fast</h1>
        <p className="text-secondary mb-0">
          Pick your essentials and we&apos;ll bring them to your door.
        </p>
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div className="d-flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`btn btn-sm rounded-pill px-3 py-2 fw-medium ${
                category === cat ? 'btn-brand text-white' : 'btn-white border'
              }`}
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="d-flex align-items-center gap-2">
          <label htmlFor="sort" className="text-secondary small fw-medium mb-0">
            Sort:
          </label>
          <select
            id="sort"
            className="form-select form-select-sm"
            style={{ width: 170 }}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="price_asc">Price Low → High</option>
            <option value="price_desc">Price High → Low</option>
            <option value="name_asc">Name A → Z</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={() => setRetry((r) => r + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5 text-secondary">
          <div className="spinner-border text-success mb-2" role="status" />
          <p className="mb-0">Loading products...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="card text-center py-5 border">
          <h5 className="fw-semibold mb-1">No products found</h5>
          <p className="text-secondary small mb-0">
            Try changing your search term or selecting another category.
          </p>
        </div>
      ) : (
        <>
          <div className="row g-4">
            {products.map((product) => (
              <div key={product._id} className="col-12 col-sm-6 col-lg-3">
                <ProductCard
                  product={product}
                  qty={getQty(product._id)}
                  onAdd={onAdd}
                  onUpdateQty={onUpdateQty}
                />
              </div>
            ))}
          </div>

          <div className="text-center mt-4">
            <p className="text-secondary small mb-2">
              Showing {products.length} of {total} products
            </p>
            {products.length < total && (
              <button
                type="button"
                className="btn btn-outline-secondary px-4 fw-medium"
                disabled={loadingMore}
                onClick={() => setPage((p) => p + 1)}
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
}
