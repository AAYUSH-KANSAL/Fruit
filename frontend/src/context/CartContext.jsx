import React, { createContext, useContext, useEffect, useReducer } from 'react';

const STORAGE_KEY = 'freshcart_cart_v1';

const CartContext = createContext(null);

const loadInitialState = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { items: [], coupon: '' };
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.items)) {
      const sanitizedItems = parsed.items
        .filter(
          (item) =>
            item &&
            typeof item.productId === 'string' &&
            Number.isInteger(item.qty) &&
            item.qty > 0
        )
        .map((item) => ({
          productId: item.productId,
          qty: item.qty,
          name: item.name || '',
          category: item.category || 'Fruits',
          unit: item.unit || '',
          price: typeof item.price === 'number' ? item.price : 0,
          stock: typeof item.stock === 'number' ? item.stock : 0,
        }));
      return {
        items: sanitizedItems,
        coupon: typeof parsed.coupon === 'string' ? parsed.coupon : '',
      };
    }
  } catch {
    // Ignore malformed storage
  }
  return { items: [], coupon: '' };
};

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD': {
      const { product } = action.payload;
      if (!product || product.stock <= 0) return state;

      const existing = state.items.find(
        (item) => item.productId === product._id
      );
      if (existing) {
        if (existing.qty >= product.stock) return state;
        return {
          ...state,
          items: state.items.map((item) =>
            item.productId === product._id
              ? { ...item, qty: item.qty + 1, stock: product.stock }
              : item
          ),
        };
      }

      return {
        ...state,
        items: [
          ...state.items,
          {
            productId: product._id,
            qty: 1,
            name: product.name,
            category: product.category,
            unit: product.unit,
            price: product.price,
            stock: product.stock,
          },
        ],
      };
    }

    case 'INCREMENT': {
      const { productId, maxStock } = action.payload;
      return {
        ...state,
        items: state.items.map((item) => {
          if (item.productId !== productId) return item;
          const limit =
            typeof maxStock === 'number' ? maxStock : item.stock;
          if (limit > 0 && item.qty >= limit) return item;
          return {
            ...item,
            qty: item.qty + 1,
            stock: typeof maxStock === 'number' ? maxStock : item.stock,
          };
        }),
      };
    }

    case 'DECREMENT': {
      const { productId } = action.payload;
      return {
        ...state,
        items: state.items
          .map((item) =>
            item.productId === productId
              ? { ...item, qty: item.qty - 1 }
              : item
          )
          .filter((item) => item.qty > 0),
      };
    }

    case 'SET_QTY': {
      const { productId, qty, stock } = action.payload;
      if (qty <= 0) {
        return {
          ...state,
          items: state.items.filter((item) => item.productId !== productId),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === productId
            ? {
                ...item,
                qty,
                stock: typeof stock === 'number' ? stock : item.stock,
              }
            : item
        ),
      };
    }

    case 'SYNC_META': {
      const { lines } = action.payload;
      const lineMap = new Map(lines.map((l) => [l.productId, l]));
      let changed = false;
      const nextItems = state.items.map((item) => {
        const line = lineMap.get(item.productId);
        if (!line) return item;
        if (
          item.name === line.name &&
          item.category === line.category &&
          item.unit === line.unit &&
          item.price === line.price &&
          item.stock === line.stock
        ) {
          return item;
        }
        changed = true;
        return {
          ...item,
          name: line.name,
          category: line.category,
          unit: line.unit,
          price: line.price,
          stock: line.stock,
        };
      });
      if (!changed) return state;
      return {
        ...state,
        items: nextItems,
      };
    }

    case 'REMOVE': {
      const { productId } = action.payload;
      return {
        ...state,
        items: state.items.filter((item) => item.productId !== productId),
      };
    }

    case 'SET_COUPON': {
      return {
        ...state,
        coupon: action.payload.coupon || '',
      };
    }

    case 'CLEAR': {
      return {
        items: [],
        coupon: '',
      };
    }

    default:
      return state;
  }
};

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const addItem = (product) => dispatch({ type: 'ADD', payload: { product } });
  const incrementItem = (productId, maxStock) =>
    dispatch({ type: 'INCREMENT', payload: { productId, maxStock } });
  const decrementItem = (productId) =>
    dispatch({ type: 'DECREMENT', payload: { productId } });
  const setItemQty = (productId, qty, stock) =>
    dispatch({ type: 'SET_QTY', payload: { productId, qty, stock } });
  const syncMeta = (lines) =>
    dispatch({ type: 'SYNC_META', payload: { lines } });
  const removeItem = (productId) =>
    dispatch({ type: 'REMOVE', payload: { productId } });
  const setCoupon = (coupon) =>
    dispatch({ type: 'SET_COUPON', payload: { coupon } });
  const clearCart = () => dispatch({ type: 'CLEAR' });

  const distinctCount = state.items.length;

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        coupon: state.coupon,
        distinctCount,
        addItem,
        incrementItem,
        decrementItem,
        setItemQty,
        syncMeta,
        removeItem,
        setCoupon,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
};
