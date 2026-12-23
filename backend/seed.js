const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config();

const Product = require('./models/Product');

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/freshcart';

const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    const dataPath = path.join(__dirname, 'data', 'freshcart-products.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const products = JSON.parse(rawData);

    await Product.deleteMany({});
    const inserted = await Product.insertMany(products);

    console.log(`Seeded ${inserted.length} products successfully.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDatabase();
