const CAT_CLASS = {
  Fruits: 'cat-fruits',
  Vegetables: 'cat-vegetables',
  Dairy: 'cat-dairy',
  Bakery: 'cat-bakery',
};

export default function ProductCard({ product, qty, onAdd, onUpdateQty }) {
  const catClass = CAT_CLASS[product.category] || 'cat-vegetables';
  const outOfStock = product.stock === 0;
  const lowStock = product.stock > 0 && product.stock <= 3;

  return (
    <div className="card h-100 product-card overflow-hidden">
      <div className={`product-tile position-relative d-flex align-items-center justify-content-center ${catClass}`}>
        <span className="fw-bold display-5">
          {product.name ? product.name[0].toUpperCase() : '?'}
        </span>
        {outOfStock && (
          <span className="stock-pill stock-out">Out of Stock</span>
        )}
        {lowStock && (
          <span className="stock-pill stock-low">Only {product.stock} left</span>
        )}
      </div>

      <div className="card-body d-flex flex-column">
        <span className={`badge rounded-pill align-self-start mb-2 cat-chip ${catClass}`}>
          {product.category}
        </span>
        <h6 className="fw-semibold fs-6 mb-1">{product.name}</h6>
        <p className="text-secondary small mb-3">{product.unit}</p>

        <div className="mt-auto d-flex align-items-center justify-content-between gap-2">
          <span className="fw-bold fs-5">₹{product.price}</span>

          {outOfStock ? (
            <button type="button" className="btn btn-sm btn-secondary" disabled>
              Unavailable
            </button>
          ) : qty > 0 ? (
            <div className="btn-group btn-group-sm border rounded" role="group">
              <button
                type="button"
                className="btn btn-light px-2"
                onClick={() => onUpdateQty(product._id, qty - 1, product.stock)}
              >
                −
              </button>
              <span className="btn btn-white disabled text-dark fw-semibold px-2 opacity-100">
                {qty}
              </span>
              <button
                type="button"
                className="btn btn-light px-2"
                disabled={qty >= product.stock}
                onClick={() => onUpdateQty(product._id, qty + 1, product.stock)}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-outline-success fw-semibold"
              onClick={() => onAdd(product)}
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
