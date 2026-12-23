const mongoose = require('mongoose');
const Product = require('../models/Product');
const { ApiError } = require('../middleware/errorHandler');

const DELIVERY_FREE_THRESHOLD = 500;
const DELIVERY_FEE = 40;
const COUPON_CODE = 'FRESH10';
const COUPON_MIN_SUBTOTAL = 300;
const COUPON_RATE = 0.1;
const COUPON_MAX_DISCOUNT = 100;

/**
 * Validates raw { items, coupon } body from /api/cart/quote or /api/orders.
 * Throws ApiError(400) for invalid payload or ApiError(404) for unknown product IDs.
 */
const validateAndPriceCart = async (body) => {
  const { items, coupon } = body || {};

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Cart items must be a non-empty array', [
      'items must be a non-empty array',
    ]);
  }

  const seenIds = new Set();
  const validationErrors = [];

  for (let i = 0; i < items.length; i += 1) {
    const entry = items[i];
    if (!entry || typeof entry !== 'object') {
      validationErrors.push(`items[${i}] must be an object`);
      continue;
    }

    const { productId, qty } = entry;

    if (
      typeof productId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      validationErrors.push(`items[${i}].productId is invalid`);
    } else if (seenIds.has(productId)) {
      validationErrors.push(`Duplicate productId in request: ${productId}`);
    } else {
      seenIds.add(productId);
    }

    if (
      typeof qty !== 'number' ||
      !Number.isFinite(qty) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      validationErrors.push(
        `items[${i}].qty must be a positive integer`
      );
    }
  }

  if (validationErrors.length > 0) {
    throw new ApiError(400, validationErrors[0], validationErrors);
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const missingIds = productIds.filter((id) => !productMap.has(id));
  if (missingIds.length > 0) {
    throw new ApiError(
      404,
      `Product not found: ${missingIds.join(', ')}`,
      missingIds
    );
  }

  let subtotal = 0;
  const lines = [];
  const issues = [];

  for (const entry of items) {
    const product = productMap.get(entry.productId);
    const lineTotal = Math.round(product.price * entry.qty);
    subtotal += lineTotal;

    let status = 'ok';
    let message = null;

    if (product.stock === 0) {
      status = 'out_of_stock';
      message = `${product.name} is out of stock.`;
      issues.push({
        productId: String(product._id),
        name: product.name,
        reason: 'out_of_stock',
        requestedQty: entry.qty,
        availableQty: 0,
        message,
      });
    } else if (entry.qty > product.stock) {
      status = 'over_stock';
      message = `Only ${product.stock} left in stock for ${product.name}.`;
      issues.push({
        productId: String(product._id),
        name: product.name,
        reason: 'over_stock',
        requestedQty: entry.qty,
        availableQty: product.stock,
        message,
      });
    }

    lines.push({
      productId: String(product._id),
      name: product.name,
      category: product.category,
      unit: product.unit,
      price: Math.round(product.price),
      qty: entry.qty,
      lineTotal,
      stock: product.stock,
      availableQty: product.stock,
      status,
      message,
    });
  }

  subtotal = Math.round(subtotal);

  // Delivery fee decided on subtotal BEFORE discount
  const deliveryFee = subtotal < DELIVERY_FREE_THRESHOLD ? DELIVERY_FEE : 0;

  // Validate coupon (case-insensitive, trimmed)
  let appliedCoupon = null;
  let discount = 0;

  if (coupon !== undefined && coupon !== null && coupon !== '') {
    if (typeof coupon !== 'string') {
      throw new ApiError(422, 'Coupon code must be a string', [
        'Invalid coupon format',
      ]);
    }

    const normalizedCoupon = coupon.trim().toUpperCase();

    if (normalizedCoupon.length > 0) {
      if (normalizedCoupon !== COUPON_CODE) {
        throw new ApiError(422, `Invalid coupon code "${coupon.trim()}"`, [
          `Coupon "${coupon.trim()}" is not valid. Try FRESH10.`,
        ]);
      }

      if (subtotal < COUPON_MIN_SUBTOTAL) {
        throw new ApiError(
          422,
          `Coupon ${COUPON_CODE} requires a minimum subtotal of ₹${COUPON_MIN_SUBTOTAL}`,
          [
            `Add ₹${COUPON_MIN_SUBTOTAL - subtotal} more to use ${COUPON_CODE}.`,
          ]
        );
      }

      appliedCoupon = COUPON_CODE;
      discount = Math.min(
        Math.round(subtotal * COUPON_RATE),
        COUPON_MAX_DISCOUNT
      );
    }
  }

  const total = Math.round(subtotal + deliveryFee - discount);

  return {
    lines,
    subtotal,
    deliveryFee,
    discount,
    total,
    coupon: appliedCoupon,
    issues,
  };
};

// POST /api/cart/quote
const quoteCart = async (req, res, next) => {
  try {
    const quote = await validateAndPriceCart(req.body);
    return res.status(200).json(quote);
  } catch (err) {
    return next(err);
  }
};

module.exports = { quoteCart, validateAndPriceCart };
