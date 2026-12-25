import { useEffect, useRef, useState } from 'react';
import { fetchCartQuote, placeOrder } from '../api/api';

const CAT_CLASS = {
  Fruits: 'cat-fruits',
  Vegetables: 'cat-vegetables',
  Dairy: 'cat-dairy',
  Bakery: 'cat-bakery',
};

export default function CartPage({
  cart,
  coupon,
  onSetCoupon,
  onUpdateQty,
  onSyncMeta,
  onRemove,
  onClearCart,
  navigate,
}) {
  const [couponInput, setCouponInput] = useState(coupon || '');
  const [couponError, setCouponError] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const reqIdRef = useRef(0);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  const cartKey = cart.map((i) => `${i.productId}:${i.qty}`).join('|');

  useEffect(() => {
    setCouponInput(coupon || '');
  }, [coupon]);

  useEffect(() => {
    const items = cartRef.current;
    if (items.length === 0) {
      setQuote(null);
      setQuoteError('');
      setCouponError('');
      setQuoteLoading(false);
      return;
    }

    const controller = new AbortController();
    const id = ++reqIdRef.current;

    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError('');
      try {
        const data = await fetchCartQuote({ items, coupon }, controller.signal);
        if (id !== reqIdRef.current) return;

        setQuote(data);
        setCouponError('');
        if (data.lines?.length) onSyncMeta(data.lines);

        // Auto-correct over-stock items
        if (data.issues?.length) {
          for (const issue of data.issues) {
            if (issue.reason === 'over_stock' && issue.availableQty > 0) {
              onUpdateQty(issue.productId, issue.availableQty, issue.availableQty);
            }
          }
        }
      } catch (err) {
        if (err.name === 'AbortError' || id !== reqIdRef.current) return;
        if (err.status === 422) {
          setCouponError(err.message);
          onSetCoupon('');
          try {
            const fallback = await fetchCartQuote(
              { items, coupon: '' },
              controller.signal
            );
            if (id === reqIdRef.current) setQuote(fallback);
          } catch (fbErr) {
            if (fbErr.name !== 'AbortError') setQuoteError(fbErr.message);
          }
        } else {
          setQuoteError(err.message || 'Failed to calculate quote.');
        }
      } finally {
        if (id === reqIdRef.current) setQuoteLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, coupon, refreshTick]);

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const code = couponInput.trim();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    setCouponError('');
    setOrderError('');
    onSetCoupon(code);
  };

  const handlePlaceOrder = async () => {
    if (submitting || cart.length === 0) return;
    setSubmitting(true);
    setOrderError('');
    try {
      const res = await placeOrder({ items: cart, coupon });
      setConfirmed(res.order);
      onClearCart();
      setQuote(null);
    } catch (err) {
      if (err.status === 409) {
        const failed = (err.errors || [])
          .map((fid) => cart.find((i) => i.productId === fid)?.name || fid)
          .join(', ');
        setOrderError(
          failed
            ? `Stock changed for: ${failed}. Quote refreshed.`
            : err.message
        );
        setRefreshTick((t) => t + 1);
      } else if (err.status === 422) {
        setCouponError(err.message);
        onSetCoupon('');
      } else {
        setOrderError(err.message || 'Order failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <main className="container py-5">
        <div className="card mx-auto text-center p-4 border" style={{ maxWidth: 480 }}>
          <div className="fs-1 text-success mb-2">✓</div>
          <h3 className="fw-bold mb-1">Order placed successfully!</h3>
          <p className="text-secondary small mb-3">
            Thank you for shopping with FreshCart.
          </p>
          <div className="bg-light border rounded p-3 text-start mb-3 small">
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Order ID</span>
              <span className="font-monospace fw-semibold">{confirmed._id}</span>
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Subtotal</span>
              <span>₹{confirmed.subtotal}</span>
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Delivery Fee</span>
              <span>{confirmed.deliveryFee === 0 ? 'Free' : `₹${confirmed.deliveryFee}`}</span>
            </div>
            {confirmed.discount > 0 && (
              <div className="d-flex justify-content-between text-success fw-semibold mb-1">
                <span>Discount ({confirmed.coupon})</span>
                <span>−₹{confirmed.discount}</span>
              </div>
            )}
            <div className="d-flex justify-content-between fw-bold border-top pt-2 mt-2">
              <span>Total Paid</span>
              <span>₹{confirmed.total}</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-brand text-white fw-semibold"
            onClick={() => navigate('/shop')}
          >
            Continue Shopping
          </button>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="container py-5">
        <div className="card text-center py-5 border">
          <h4 className="fw-semibold mb-2">Your cart is empty</h4>
          <p className="text-secondary small mb-3">
            Looks like you haven&apos;t added any groceries yet.
          </p>
          <div>
            <button
              type="button"
              className="btn btn-brand text-white px-4 fw-semibold"
              onClick={() => navigate('/shop')}
            >
              Browse Shop
            </button>
          </div>
        </div>
      </main>
    );
  }

  const lineMap = new Map((quote?.lines || []).map((l) => [l.productId, l]));
  const issueMap = new Map((quote?.issues || []).map((i) => [i.productId, i]));
  const hasIssues = Boolean(quote?.issues?.length);

  return (
    <main className="container py-4">
      <div className="mb-4">
        <h1 className="fw-bold fs-2 mb-1">
          Your Cart ({cart.length} {cart.length === 1 ? 'item' : 'items'})
        </h1>
        <p className="text-secondary mb-0">
          Review your items before placing the order.
        </p>
      </div>

      {quoteError && <div className="alert alert-danger">{quoteError}</div>}
      {orderError && <div className="alert alert-danger">{orderError}</div>}

      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-8">
          <div className="card border overflow-hidden mb-3">
            {cart.map((item) => {
              const line = lineMap.get(item.productId);
              const issue = issueMap.get(item.productId);
              const name = line?.name || item.name;
              const category = line?.category || item.category;
              const unit = line?.unit || item.unit;
              const price = line?.price ?? null;
              const total = line?.lineTotal ?? null;
              const stock = line?.stock ?? item.stock;
              const catClass = CAT_CLASS[category] || 'cat-vegetables';

              return (
                <div
                  key={item.productId}
                  className={`d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 border-bottom ${
                    issue ? 'bg-danger-subtle' : 'bg-white'
                  }`}
                >
                  <div className="d-flex align-items-center gap-3">
                    <div className={`cart-tile fw-bold fs-4 rounded ${catClass}`}>
                      {name ? name[0].toUpperCase() : '?'}
                    </div>
                    <div>
                      <div className="fw-semibold">{name}</div>
                      <div className="text-secondary small">
                        {price !== null ? `₹${price}` : '—'}
                        {unit ? ` / ${unit}` : ''}
                      </div>
                      {issue && (
                        <div className="text-danger small fw-medium mt-1">
                          {issue.message}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-3">
                    <div className="btn-group btn-group-sm border rounded">
                      <button
                        type="button"
                        className="btn btn-light px-2"
                        onClick={() => onUpdateQty(item.productId, item.qty - 1, stock)}
                      >
                        −
                      </button>
                      <span className="btn btn-white disabled text-dark fw-semibold px-2 opacity-100">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        className="btn btn-light px-2"
                        disabled={stock > 0 && item.qty >= stock}
                        onClick={() => onUpdateQty(item.productId, item.qty + 1, stock)}
                      >
                        +
                      </button>
                    </div>

                    <div className="fw-bold text-end" style={{ minWidth: 60 }}>
                      {total !== null ? `₹${total}` : '—'}
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm text-danger fw-bold fs-5 px-2 py-0"
                      onClick={() => onRemove(item.productId)}
                      aria-label={`Remove ${name}`}
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <a
            href="/shop"
            onClick={(e) => {
              e.preventDefault();
              navigate('/shop');
            }}
            className="text-decoration-none fw-semibold brand-green"
          >
            ← Continue Shopping
          </a>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card border p-4 bg-white">
            <h5 className="fw-semibold mb-3">Order Summary</h5>

            <div className="d-flex justify-content-between mb-2 small">
              <span>Subtotal</span>
              <span>{quote ? `₹${quote.subtotal}` : '—'}</span>
            </div>
            <div className="d-flex justify-content-between mb-2 small">
              <span>Delivery Fee</span>
              <span className={quote?.deliveryFee === 0 ? 'text-success fw-semibold' : ''}>
                {quote
                  ? quote.deliveryFee === 0
                    ? 'Free'
                    : `₹${quote.deliveryFee}`
                  : '—'}
              </span>
            </div>
            {quote?.discount > 0 && (
              <div className="d-flex justify-content-between mb-2 small text-success fw-semibold">
                <span>Discount ({quote.coupon})</span>
                <span>−₹{quote.discount}</span>
              </div>
            )}

            <form className="my-3" onSubmit={handleApplyCoupon}>
              <div className="input-group input-group-sm">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Coupon code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-outline-secondary fw-semibold"
                  disabled={quoteLoading}
                >
                  Apply
                </button>
              </div>
              {couponError && (
                <div className="text-danger small mt-1">{couponError}</div>
              )}
              {quote?.coupon && (
                <button
                  type="button"
                  className="btn btn-link btn-sm text-danger p-0 mt-1"
                  onClick={() => {
                    setCouponInput('');
                    setCouponError('');
                    onSetCoupon('');
                  }}
                >
                  Remove coupon
                </button>
              )}
            </form>

            <hr />

            <div className="d-flex justify-content-between fw-bold fs-5 mb-3">
              <span>Total</span>
              <span>{quote ? `₹${quote.total}` : '—'}</span>
            </div>

            <button
              type="button"
              className="btn btn-brand text-white w-100 fw-semibold py-2"
              disabled={submitting || quoteLoading || !quote || hasIssues}
              onClick={handlePlaceOrder}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Placing Order...
                </>
              ) : (
                'Place Order'
              )}
            </button>

            <p className="text-secondary small text-center mt-2 mb-0">
              Free delivery on orders of ₹500 or more
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
