const express = require('express');
const { quoteCart } = require('../controllers/cartController');

const router = express.Router();

router.post('/quote', quoteCart);

module.exports = router;
