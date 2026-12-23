const Product = require('../models/Product');
const Order = require('../models/Order');
const { ApiError } = require('../middleware/errorHandler');
const { validateAndPriceCart } = require('./cartController');

// POST /api/orders
const createOrder = async (req, res, next) => {
  const decremented = [];

  try {
    // Re-price from DB and validate items & coupon
    const quote = await validateAndPriceCart(req.body);

    // Atomically decrement stock for each item one by one
    const failingProductIds = [];

    for (const line of quote.lines) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: line.productId,
          stock: { $gte: line.qty },
        },
        {
          $inc: { stock: -line.qty },
        },
        { new: true }
      );

      if (!updated) {
        failingProductIds.push(line.productId);
        continue;
      }

      decremented.push({ productId: line.productId, qty: line.qty });
    }

    // Rollback all earlier decrements if any line failed
    if (failingProductIds.length > 0) {
      if (decremented.length > 0) {
        await Promise.all(
          decremented.map((item) =>
            Product.findByIdAndUpdate(item.productId, {
              $inc: { stock: item.qty },
            })
          )
        );
      }

      throw new ApiError(
        409,
        'Insufficient stock for one or more items',
        failingProductIds
      );
    }

    const orderItems = quote.lines.map((line) => ({
      product: line.productId,
      name: line.name,
      price: line.price,
      qty: line.qty,
    }));

    const order = await Order.create({
      items: orderItems,
      subtotal: quote.subtotal,
      deliveryFee: quote.deliveryFee,
      discount: quote.discount,
      total: quote.total,
      coupon: quote.coupon,
    });

    return res.status(201).json({ order });
  } catch (err) {
    // Safety rollback if Order.create fails after stock was decremented
    if (!(err instanceof ApiError) && decremented.length > 0) {
      try {
        await Promise.all(
          decremented.map((item) =>
            Product.findByIdAndUpdate(item.productId, {
              $inc: { stock: item.qty },
            })
          )
        );
      } catch (rollbackErr) {
        console.error('Rollback failed:', rollbackErr);
      }
    }
    return next(err);
  }
};

module.exports = { createOrder };
