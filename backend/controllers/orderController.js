const Product = require('../models/Product');
const Order = require('../models/Order');
const { createError } = require('../middleware/errorHandler');
const { calculateQuote } = require('./cartController');

const createOrder = async (req, res, next) => {
  const decremented = [];
  try {
    const quote = await calculateQuote(req.body);
    const failedIds = [];

    for (const line of quote.lines) {
      const updated = await Product.findOneAndUpdate(
        { _id: line.productId, stock: { $gte: line.qty } },
        { $inc: { stock: -line.qty } },
        { new: true }
      );
      if (!updated) {
        failedIds.push(line.productId);
      } else {
        decremented.push({ productId: line.productId, qty: line.qty });
      }
    }

    if (failedIds.length > 0) {
      await Promise.all(
        decremented.map((d) =>
          Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.qty } })
        )
      );
      throw createError(409, 'Insufficient stock for one or more items', failedIds);
    }

    const order = await Order.create({
      items: quote.lines.map((l) => ({
        product: l.productId,
        name: l.name,
        price: l.price,
        qty: l.qty,
      })),
      subtotal: quote.subtotal,
      deliveryFee: quote.deliveryFee,
      discount: quote.discount,
      total: quote.total,
      coupon: quote.coupon,
    });

    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrder };
