export default function Navbar({ path, navigate, cartCount, search, onSearch }) {
  const go = (e, to) => {
    e.preventDefault();
    navigate(to);
  };

  return (
    <nav className="navbar bg-white border-bottom sticky-top" style={{ height: 64 }}>
      <div className="container d-flex align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-4 flex-grow-1">
          <a
            href="/shop"
            onClick={(e) => go(e, '/shop')}
            className="fw-bold fs-4 text-decoration-none brand-green"
          >
            FreshCart
          </a>

          <div className="d-flex align-items-center gap-3">
            <a
              href="/shop"
              onClick={(e) => go(e, '/shop')}
              className={`nav-tab ${path === '/shop' ? 'active' : ''}`}
            >
              Shop
            </a>
            <a
              href="/cart"
              onClick={(e) => go(e, '/cart')}
              className={`nav-tab ${path === '/cart' ? 'active' : ''}`}
            >
              Cart
            </a>
          </div>

          <input
            type="search"
            className="form-control search-box d-none d-md-block"
            placeholder="Search groceries..."
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search groceries"
          />
        </div>

        <a
          href="/cart"
          onClick={(e) => go(e, '/cart')}
          className="btn btn-light position-relative d-flex align-items-center gap-2 border"
        >
          <span aria-hidden="true">🛒</span>
          <span className="fw-medium">Cart</span>
          {cartCount > 0 && (
            <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
              {cartCount}
            </span>
          )}
        </a>
      </div>
    </nav>
  );
}
