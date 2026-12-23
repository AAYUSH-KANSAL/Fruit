const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['Fruits', 'Vegetables', 'Dairy', 'Bakery'],
        message: 'Category must be one of Fruits, Vegetables, Dairy, Bakery',
      },
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Price must be an integer',
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stock is required'],
      min: [0, 'Stock must be non-negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Stock must be an integer',
      },
    },
  },
  {
    timestamps: false,
  }
);

productSchema.index({ category: 1, name: 1 });
productSchema.index({ price: 1 });

module.exports = mongoose.model('Product', productSchema);
