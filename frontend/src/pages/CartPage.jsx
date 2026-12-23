import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCartQuote, placeOrder } from '../api/api';
import { useCart } from '../context/CartContext';

const getCategoryClass = (category) => {
  switch (category) {
    case 'Fruits':
      return 'cat-fruits';
    case 'Vegetables':
      return 'cat-vegetables';
    case 'Dairy':
      return 'cat-dairy';
    case 'Bakery':
      return 'cat-bakery';
    default:
      return 'cat-vegetables';
  }
};

const CartPage = () => {
  const {
    items,
    coupon,
    incrementItem,
    decrementItem,
    setItemQty,
    syncMeta,
    removeItem,
    setCoupon,
    clearCart,
  } = useCart();

  const [couponInput, setCouponInput] = useState(coupon || '');
  const [couponError, setCouponError] = useState('');

  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [conflictIds, setConflictIds] = useState([]);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [quoteRefreshTick, setQuoteRefreshTick] = useState(0);
  const [autoCorrectedMessages, setAutoCorrectedMessages] = useState({});

  const requestIdRef = useRef(0);
  const abortRef = useRef(null);

  useEffect(() => {
    setCouponInput(coupon || '');
  }, [coupon]);

  const requestQuote = useCallback(
    async (cartItems, activeCoupon) => {
      if (!cartItems || cartItems.length === 0) {
        setQuote(null);
        setQuoteError('');
        setCouponError('');
        setQuoteLoading(false);
        return;
      }

      const currentRequestId = requestIdRef.current + 1;
      requestIdRef.current = currentRequestId;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setQuoteLoading(true);
      setQuoteError('');

      try {
        const data = await fetchCartQuote(
          { items: cartItems, coupon: activeCoupon },
          controller.signal
        );

        if (requestIdRef.current !== currentRequestId) return;

        setQuote(data);
        setCouponError('');

        if (Array.isArray(data.lines) && data.lines.length > 0) {
          syncMeta(data.lines);
        }

        // Auto-correct any over-stock items to available stock (keep out-of-stock flagged)
        if (Array.isArray(data.issues) && data.issues.length > 0) {
          const nextMessages = {};
          for (const issue of data.issues) {
            nextMessages[issue.productId] = issue.message;
            if (
              issue.reason === 'over_stock' &&
              issue.availableQty > 0
            ) {
              setItemQty(
                issue.productId,
                issue.availableQty,
                issue.availableQty
              );
            }
          }
          setAutoCorrectedMessages((prev) => ({ ...prev, ...nextMessages }));
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (requestIdRef.current !== currentRequestId) return;

        if (err.status === 422) {
          // Invalid or ineligible coupon — show server message inline, re-quote without coupon
          setCouponError(err.message);
          setCoupon('');
          try {
            const fallbackQuote = await fetchCartQuote(
              { items: cartItems, coupon: '' },
              controller.signal
            );
            if (requestIdRef.current === currentRequestId) {
              setQuote(fallbackQuote);
            }
          } catch (fallbackErr) {
            if (fallbackErr.name !== 'AbortError') {
              setQuoteError(fallbackErr.message || 'Unable to compute quote.');
            }
          }
        } else {
          setQuoteError(err.message || 'Failed to load cart quote.');
        }
      } finally {
        if (requestIdRef.current === currentRequestId) {
          setQuoteLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const itemsKey = items
    .map((item) => `${item.productId}:${item.qty}`)
    .join('|');

  // Debounced quote call whenever cart item IDs/quantities or coupon change
  useEffect(() => {
    const timer = setTimeout(() => {
      requestQuote(itemsRef.current, coupon);
    }, 200);

    return () => {
      clearTimeout(timer);
    };
  }, [itemsKey, coupon, quoteRefreshTick, requestQuote]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    const trimmed = couponInput.trim();
    if (!trimmed) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setCouponError('');
    setOrderError('');
    setCoupon(trimmed);
  };

  const handleRemoveCoupon = () => {
    setCouponInput('');
    setCouponError('');
    setCoupon('');
  };

  const handlePlaceOrder = async () => {
    if (submitting || items.length === 0) return;

    setSubmitting(true);
    setOrderError('');
    setConflictIds([]);

    try {
      const result = await placeOrder({ items, coupon });
      setConfirmedOrder(result.order);
      clearCart();
      setQuote(null);
      setAutoCorrectedMessages({});
    } catch (err) {
      if (err.status === 409) {
        const failedIds = Array.isArray(err.errors) ? err.errors : [];
        setConflictIds(failedIds);

        const failedNames = failedIds
          .map((id) => {
            const match = items.find((i) => i.productId === id);
            return match ? match.name : id;
          })
          .join(', ');

        setOrderError(
          failedNames
            ? `Stock changed for: ${failedNames}. Your cart quote has been refreshed.`
            : err.message || 'Stock conflict occurred. Please review your cart.'
        );
        // Refresh quote from server
        setQuoteRefreshTick((t) => t + 1);
      } else if (err.status === 422) {
        setCouponError(err.message);
        setCoupon('');
      } else {
        setOrderError(err.message || 'Failed to place order. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Order confirmation screen
  if (confirmedOrder) {
    return (
      <main className="page-container">
        <div className="order-confirmation">
          <div className="confirmation-icon" aria-hidden="true">
            ✓
          </div>
          <h1 className="page-title">Order placed successfully!</h1>
          <p className="page-subtitle">
            Thank you for shopping with FreshCart. Your fresh groceries are on
            the way.
          </p>

          <div className="confirmation-card">
            <div className="confirmation-row">
              <span className="text-secondary">Order ID</span>
              <span className="confirmation-id">{confirmedOrder._id}</span>
            </div>
            <div className="confirmation-row">
              <span className="text-secondary">Items</span>
              <span>{confirmedOrder.items.length}</span>
            </div>
            <div className="confirmation-row">
              <span className="text-secondary">Subtotal</span>
              <span>₹{confirmedOrder.subtotal}</span>
            </div>
            <div className="confirmation-row">
              <span className="text-secondary">Delivery Fee</span>
              <span>
                {confirmedOrder.deliveryFee === 0
                  ? 'Free'
                  : `₹${confirmedOrder.deliveryFee}`}
              </span>
            </div>
            {confirmedOrder.discount > 0 && (
              <div className="confirmation-row discount-row">
                <span>Discount ({confirmedOrder.coupon})</span>
                <span>−₹{confirmedOrder.discount}</span>
              </div>
            )}
            <div className="confirmation-row confirmation-total">
              <span>Total Paid</span>
              <span>₹{confirmedOrder.total}</span>
            </div>
          </div>

          <Link to="/shop" className="btn-primary confirmation-btn">
            Continue Shopping
          </Link>
        </div>
      </main>
    );
  }

  // Empty cart state
  if (items.length === 0) {
    return (
      <main className="page-container">
        <div className="empty-state">
          <h1 className="empty-title">Your cart is empty</h1>
          <p className="empty-subtitle">
            Looks like you haven&apos;t added any groceries yet.
          </p>
          <Link to="/shop" className="btn-primary">
            Browse Shop
          </Link>
        </div>
      </main>
    );
  }

  const lineMap = new Map(
    (quote && Array.isArray(quote.lines) ? quote.lines : []).map((l) => [
      l.productId,
      l,
    ])
  );
  const issueMap = new Map(
    (quote && Array.isArray(quote.issues) ? quote.issues : []).map((i) => [
      i.productId,
      i,
    ])
  );

  const hasBlockingIssues =
    quote && Array.isArray(quote.issues) && quote.issues.length > 0;
  const disablePlaceOrder =
    submitting || quoteLoading || !quote || hasBlockingIssues;

  return (
    <main className="page-container">
      <section className="page-header">
        <h1 className="page-title">
          Your Cart ({items.length} {items.length === 1 ? 'item' : 'items'})
        </h1>
        <p className="page-subtitle">
          Review your items before placing the order.
        </p>
      </section>

      {quoteError && (
        <div className="state-banner state-error" role="alert">
          <p>{quoteError}</p>
        </div>
      )}

      {orderError && (
        <div className="state-banner state-error" role="alert">
          <p>{orderError}</p>
        </div>
      )}

      <div className="cart-layout">
        <div className="cart-items-column">
          <div className="cart-list">
            {items.map((item) => {
              const serverLine = lineMap.get(item.productId);
              const issue = issueMap.get(item.productId);
              const isConflict = conflictIds.includes(item.productId);

              const name = (serverLine && serverLine.name) || item.name;
              const category =
                (serverLine && serverLine.category) || item.category;
              const unit = (serverLine && serverLine.unit) || item.unit;
              const unitPrice = serverLine ? serverLine.price : null;
              const lineTotal = serverLine ? serverLine.lineTotal : null;
              const maxStock = serverLine ? serverLine.stock : item.stock;
              const catClass = getCategoryClass(category);
              const initial = name ? name.charAt(0).toUpperCase() : '?';

              const warningMsg =
                (issue && issue.message) ||
                autoCorrectedMessages[item.productId] ||
                (isConflict ? 'Insufficient stock available.' : '');

              return (
                <div
                  key={item.productId}
                  className={`cart-row ${
                    issue || isConflict ? 'cart-row-error' : ''
                  }`}
                >
                  <div className={`cart-tile ${catClass}`}>
                    <span>{initial}</span>
                  </div>

                  <div className="cart-item-info">
                    <h3 className="cart-item-name">{name || 'Product'}</h3>
                    <p className="cart-item-unit">
                      {unitPrice !== null ? `₹${unitPrice}` : '—'}
                      {unit ? ` / ${unit}` : ''}
                    </p>
                    {warningMsg && (
                      <p className="cart-inline-error" role="alert">
                        {warningMsg}
                      </p>
                    )}
                  </div>

                  <div className="cart-item-actions">
                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="stepper-btn"
                        onClick={() => decrementItem(item.productId)}
                        aria-label={`Decrease quantity of ${name}`}
                      >
                        −
                      </button>
                      <span className="stepper-value">{item.qty}</span>
                      <button
                        type="button"
                        className="stepper-btn"
                        onClick={() =>
                          incrementItem(item.productId, maxStock)
                        }
                        disabled={maxStock > 0 && item.qty >= maxStock}
                        aria-label={`Increase quantity of ${name}`}
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-line-total">
                      {quoteLoading && lineTotal === null
                        ? '...'
                        : lineTotal !== null
                        ? `₹${lineTotal}`
                        : '—'}
                    </div>

                    <button
                      type="button"
                      className="btn-remove"
                      onClick={() => {
                        removeItem(item.productId);
                        setAutoCorrectedMessages((prev) => {
                          const next = { ...prev };
                          delete next[item.productId];
                          return next;
                        });
                      }}
                      aria-label={`Remove ${name} from cart`}
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <Link to="/shop" className="continue-shopping-link">
            ← Continue Shopping
          </Link>
        </div>

        <aside className="order-summary-panel" aria-label="Order Summary">
          <h2 className="panel-heading">Order Summary</h2>

          <div className="summary-rows">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>
                {quote ? `₹${quote.subtotal}` : quoteLoading ? '...' : '—'}
              </span>
            </div>

            <div className="summary-row">
              <span>Delivery Fee</span>
              <span
                className={
                  quote && quote.deliveryFee === 0 ? 'text-green-bold' : ''
                }
              >
                {quote
                  ? quote.deliveryFee === 0
                    ? 'Free'
                    : `₹${quote.deliveryFee}`
                  : quoteLoading
                  ? '...'
                  : '—'}
              </span>
            </div>

            {quote && quote.discount > 0 && (
              <div className="summary-row discount-row">
                <span>Discount ({quote.coupon})</span>
                <span>−₹{quote.discount}</span>
              </div>
            )}
          </div>

          <form className="coupon-form" onSubmit={handleApplyCoupon}>
            <div className="coupon-input-group">
              <input
                type="text"
                className="coupon-input"
                placeholder="Coupon code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                aria-label="Coupon code"
              />
              <button
                type="submit"
                className="btn-apply-coupon"
                disabled={quoteLoading}
              >
                Apply
              </button>
            </div>

            {couponError && (
              <p className="coupon-error" role="alert">
                {couponError}
              </p>
            )}

            {quote && quote.coupon && (
              <button
                type="button"
                className="btn-remove-coupon"
                onClick={handleRemoveCoupon}
              >
                Remove coupon
              </button>
            )}
          </form>

          <div className="summary-divider" />

          <div className="summary-total-row">
            <span>Total</span>
            <span>
              {quote ? `₹${quote.total}` : quoteLoading ? '...' : '—'}
            </span>
          </div>

          <button
            type="button"
            className="btn-primary btn-place-order"
            onClick={handlePlaceOrder}
            disabled={disablePlaceOrder}
          >
            {submitting ? (
              <span className="spinner-wrap">
                <span className="spinner" aria-hidden="true" />
                Placing Order...
              </span>
            ) : (
              'Place Order'
            )}
          </button>

          <p className="delivery-helper-text">
            Free delivery on orders of ₹500 or more
          </p>
        </aside>
      </div>
    </main>
  );
};

export default CartPage;
