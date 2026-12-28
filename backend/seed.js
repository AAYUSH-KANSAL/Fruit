const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('./models/Product');

const products = [
  { name: 'Apples', category: 'Fruits', unit: '1 kg', price: 120, stock: 15 },
  { name: 'Bananas', category: 'Fruits', unit: '1 dozen', price: 60, stock: 20 },
  { name: 'Tomatoes', category: 'Vegetables', unit: '1 kg', price: 40, stock: 18 },
  { name: 'Spinach', category: 'Vegetables', unit: '1 bunch', price: 30, stock: 25 },
  { name: 'Milk', category: 'Dairy', unit: '1 litre', price: 56, stock: 20 },
  { name: 'Paneer', category: 'Dairy', unit: '200 g', price: 90, stock: 3 },
  { name: 'Brown Bread', category: 'Bakery', unit: '1 loaf', price: 45, stock: 12 },
  { name: 'Carrots', category: 'Vegetables', unit: '1 kg', price: 50, stock: 0 },
  { name: 'Oranges', category: 'Fruits', unit: '1 kg', price: 80, stock: 14 },
  { name: 'Mangoes', category: 'Fruits', unit: '1 kg', price: 150, stock: 2 },
  { name: 'Grapes', category: 'Fruits', unit: '500 g', price: 75, stock: 10 },
  { name: 'Pomegranate', category: 'Fruits', unit: '500 g', price: 110, stock: 8 },
  { name: 'Potatoes', category: 'Vegetables', unit: '1 kg', price: 35, stock: 30 },
  { name: 'Onions', category: 'Vegetables', unit: '1 kg', price: 45, stock: 25 },
  { name: 'Capsicum', category: 'Vegetables', unit: '500 g', price: 55, stock: 3 },
  { name: 'Curd', category: 'Dairy', unit: '500 g', price: 42, stock: 16 },
  { name: 'Butter', category: 'Dairy', unit: '100 g', price: 58, stock: 14 },
  { name: 'Cheese Slices', category: 'Dairy', unit: '200 g', price: 135, stock: 9 },
  { name: 'Greek Yogurt', category: 'Dairy', unit: '400 g', price: 115, stock: 0 },
  { name: 'White Bread', category: 'Bakery', unit: '1 loaf', price: 40, stock: 15 },
  { name: 'Croissant', category: 'Bakery', unit: '2 pcs', price: 95, stock: 2 },
  { name: 'Garlic Bread', category: 'Bakery', unit: '1 pack', price: 85, stock: 11 },
  { name: 'Whole Wheat Buns', category: 'Bakery', unit: '4 pcs', price: 55, stock: 10 },
  { name: 'Blueberry Muffin', category: 'Bakery', unit: '2 pcs', price: 120, stock: 0 },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    await Product.deleteMany({});
    const inserted = await Product.insertMany(products);
    console.log(`Seeded ${inserted.length} products.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
