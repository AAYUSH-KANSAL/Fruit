import React from 'react';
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

const ProductCard = ({ product }) => {
  const { items, addItem, incrementItem, decrementItem } = useCart();
  const cartItem = items.find((item) => item.productId === product._id);
  const qty = cartItem ? cartItem.qty : 0;

  const isOutOfStock = product.stock === 0;
  const isLowStock = product.stock > 0 && product.stock <= 3;
  const initial = product.name ? product.name.charAt(0).toUpperCase() : '?';
  const catClass = getCategoryClass(product.category);

  return (
    <article className="product-card">
      <div className={`product-tile ${catClass}`}>
        <span className="product-initial">{initial}</span>
        {isOutOfStock && (
          <span className="stock-tag stock-tag-out">Out of Stock</span>
        )}
        {isLowStock && (
          <span className="stock-tag stock-tag-low">
            Only {product.stock} left
          </span>
        )}
      </div>

      <div className="product-body">
        <span className={`category-tag ${catClass}`}>{product.category}</span>
        <h3 className="product-name">{product.name}</h3>
        <p className="product-unit">{product.unit}</p>

        <div className="product-footer">
          <span className="product-price">₹{product.price}</span>

          {isOutOfStock ? (
            <button
              type="button"
              className="btn-unavailable"
              disabled
            >
              Unavailable
            </button>
          ) : qty > 0 ? (
            <div className="qty-stepper" aria-label={`Quantity for ${product.name}`}>
              <button
                type="button"
                className="stepper-btn"
                onClick={() => decrementItem(product._id)}
                aria-label={`Decrease quantity of ${product.name}`}
              >
                −
              </button>
              <span className="stepper-value">{qty}</span>
              <button
                type="button"
                className="stepper-btn"
                onClick={() => incrementItem(product._id, product.stock)}
                disabled={qty >= product.stock}
                aria-label={`Increase quantity of ${product.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-add-to-cart"
              onClick={() => addItem(product)}
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
