const mongoose = require('mongoose');
const Product = require('../models/Product');
const { createError } = require('../middleware/errorHandler');

const calculateQuote = async ({ items, coupon } = {}) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw createError(400, 'Items must be a non-empty array');
  }

  const seen = new Set();
  for (const item of items) {
    if (!item || !mongoose.Types.ObjectId.isValid(item.productId)) {
      throw createError(400, 'Invalid productId');
    }
    if (seen.has(item.productId)) {
      throw createError(400, `Duplicate productId: ${item.productId}`);
    }
    if (!Number.isInteger(item.qty) || item.qty <= 0) {
      throw createError(400, 'Quantity must be a positive integer');
    }
    seen.add(item.productId);
  }

  const ids = items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids } });
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const missing = ids.filter((id) => !productMap.has(id));
  if (missing.length) {
    throw createError(404, `Product not found: ${missing.join(', ')}`, missing);
  }

  let subtotal = 0;
  const lines = [];
  const issues = [];

  for (const item of items) {
    const p = productMap.get(item.productId);
    const lineTotal = Math.round(p.price * item.qty);
    subtotal += lineTotal;

    let status = 'ok';
    let message = null;

    if (p.stock === 0) {
      status = 'out_of_stock';
      message = `${p.name} is out of stock.`;
      issues.push({ productId: String(p._id), name: p.name, reason: status, requestedQty: item.qty, availableQty: 0, message });
    } else if (item.qty > p.stock) {
      status = 'over_stock';
      message = `Only ${p.stock} left in stock for ${p.name}.`;
      issues.push({ productId: String(p._id), name: p.name, reason: status, requestedQty: item.qty, availableQty: p.stock, message });
    }

    lines.push({
      productId: String(p._id),
      name: p.name,
      category: p.category,
      unit: p.unit,
      price: Math.round(p.price),
      qty: item.qty,
      lineTotal,
      stock: p.stock,
      availableQty: p.stock,
      status,
      message,
    });
  }

  subtotal = Math.round(subtotal);
  const deliveryFee = subtotal < 500 ? 40 : 0;

  let appliedCoupon = null;
  let discount = 0;

  if (coupon && String(coupon).trim() !== '') {
    const code = String(coupon).trim().toUpperCase();
    if (code !== 'FRESH10') {
      throw createError(422, `Invalid coupon code "${coupon}"`);
    }
    if (subtotal < 300) {
      throw createError(422, 'Coupon FRESH10 requires a minimum subtotal of ₹300');
    }
    appliedCoupon = 'FRESH10';
    discount = Math.min(Math.round(subtotal * 0.1), 100);
  }

  const total = Math.round(subtotal + deliveryFee - discount);
  return { lines, subtotal, deliveryFee, discount, total, coupon: appliedCoupon, issues };
};

const quoteCart = async (req, res, next) => {
  try {
    const quote = await calculateQuote(req.body);
    res.json(quote);
  } catch (err) {
    next(err);
  }
};

module.exports = { quoteCart, calculateQuote };
