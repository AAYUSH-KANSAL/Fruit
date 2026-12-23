import React, { useEffect, useRef, useState } from 'react';
import { fetchProducts } from '../api/api';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Fruits', 'Vegetables', 'Dairy', 'Bakery'];
const SORT_OPTIONS = [
  { value: 'price_asc', label: 'Price Low → High' },
  { value: 'price_desc', label: 'Price High → Low' },
  { value: 'name_asc', label: 'Name A → Z' },
];
const PAGE_LIMIT = 8;

const ShopPage = ({ debouncedSearch }) => {
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('price_asc');
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  // Guard against stale/out-of-order API responses
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);

  // Reset to page 1 when filters/search/sort change
  useEffect(() => {
    setPage(1);
  }, [category, sort, debouncedSearch]);

  useEffect(() => {
    const currentRequestId = requestIdRef.current + 1;
    requestIdRef.current = currentRequestId;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    const loadProducts = async () => {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError('');

      try {
        const data = await fetchProducts(
          {
            category,
            search: debouncedSearch,
            sort,
            page,
            limit: PAGE_LIMIT,
          },
          controller.signal
        );

        // Ignore stale responses
        if (requestIdRef.current !== currentRequestId) return;

        if (page === 1) {
          setProducts(data.items || []);
        } else {
          setProducts((prev) => {
            const existingIds = new Set(prev.map((p) => p._id));
            const newItems = (data.items || []).filter(
              (p) => !existingIds.has(p._id)
            );
            return [...prev, ...newItems];
          });
        }
        setTotal(typeof data.total === 'number' ? data.total : 0);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (requestIdRef.current !== currentRequestId) return;
        setError(err.message || 'Failed to load products.');
      } finally {
        if (requestIdRef.current === currentRequestId) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    };

    loadProducts();

    return () => {
      controller.abort();
    };
  }, [category, sort, debouncedSearch, page, retryTick]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setPage(1);
  };

  const handleSortChange = (e) => {
    setSort(e.target.value);
    setPage(1);
  };

  const handleLoadMore = () => {
    if (!loadingMore && products.length < total) {
      setPage((prev) => prev + 1);
    }
  };

  const hasMore = products.length < total;

  return (
    <main className="page-container">
      <section className="page-header">
        <h1 className="page-title">Fresh groceries, delivered fast</h1>
        <p className="page-subtitle">
          Pick your essentials and we&apos;ll bring them to your door.
        </p>
      </section>

      <section className="shop-controls">
        <div className="category-chips" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? 'chip-active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="sort-control">
          <label htmlFor="sort-select" className="sort-label">
            Sort:
          </label>
          <select
            id="sort-select"
            className="sort-select"
            value={sort}
            onChange={handleSortChange}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="state-banner state-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setRetryTick((t) => t + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="product-grid" aria-busy="true">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="product-card skeleton-card">
              <div className="skeleton-tile" />
              <div className="skeleton-line short" />
              <div className="skeleton-line" />
              <div className="skeleton-line tiny" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <p className="empty-title">No products found</p>
          <p className="empty-subtitle">
            Try changing your search term or selecting another category.
          </p>
        </div>
      ) : (
        <>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>

          <div className="pagination-footer">
            <p className="showing-text">
              Showing {products.length} of {total} products
            </p>
            {hasMore && (
              <button
                type="button"
                className="btn-load-more"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        </>
      )}
    </main>
  );
};

export default ShopPage;
