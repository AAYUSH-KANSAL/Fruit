const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const parseResponse = async (response) => {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      (data && data.message) || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.errors = (data && data.errors) || [];
    error.data = data;
    throw error;
  }

  return data;
};

export const fetchProducts = async (
  { category = 'All', search = '', sort = 'price_asc', page = 1, limit = 8 },
  signal
) => {
  const params = new URLSearchParams();
  if (category && category !== 'All') {
    params.set('category', category);
  }
  if (search && search.trim().length > 0) {
    params.set('search', search.trim());
  }
  if (sort) {
    params.set('sort', sort);
  }
  params.set('page', String(page));
  params.set('limit', String(limit));

  const response = await fetch(`${API_BASE_URL}/api/products?${params.toString()}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    signal,
  });

  return parseResponse(response);
};

export const fetchCartQuote = async ({ items, coupon }, signal) => {
  const body = {
    items: items.map((item) => ({
      productId: item.productId,
      qty: item.qty,
    })),
  };

  if (coupon && coupon.trim().length > 0) {
    body.coupon = coupon.trim();
  }

  const response = await fetch(`${API_BASE_URL}/api/cart/quote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  return parseResponse(response);
};

export const placeOrder = async ({ items, coupon }) => {
  const body = {
    items: items.map((item) => ({
      productId: item.productId,
      qty: item.qty,
    })),
  };

  if (coupon && coupon.trim().length > 0) {
    body.coupon = coupon.trim();
  }

  const response = await fetch(`${API_BASE_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  return parseResponse(response);
};
