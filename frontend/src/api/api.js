const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

async function request(url, options = {}) {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Error ${res.status}`);
    err.status = res.status;
    err.errors = data.errors || [];
    throw err;
  }
  return data;
}

export function fetchProducts({ category = 'All', search = '', sort = 'price_asc', page = 1, limit = 8 }, signal) {
  const params = new URLSearchParams({ sort, page, limit });
  if (category !== 'All') params.set('category', category);
  if (search.trim()) params.set('search', search.trim());
  return request(`/api/products?${params}`, { signal });
}

export function fetchCartQuote({ items, coupon }, signal) {
  const body = { items: items.map(({ productId, qty }) => ({ productId, qty })) };
  if (coupon?.trim()) body.coupon = coupon.trim();
  return request('/api/cart/quote', { method: 'POST', body: JSON.stringify(body), signal });
}

export function placeOrder({ items, coupon }) {
  const body = { items: items.map(({ productId, qty }) => ({ productId, qty })) };
  if (coupon?.trim()) body.coupon = coupon.trim();
  return request('/api/orders', { method: 'POST', body: JSON.stringify(body) });
}
