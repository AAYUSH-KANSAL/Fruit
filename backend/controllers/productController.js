const Product = require('../models/Product');

const ALLOWED_CATEGORIES = ['Fruits', 'Vegetables', 'Dairy', 'Bakery'];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getSortOption = (sortParam) => {
  switch (sortParam) {
    case 'price_asc':
      return { price: 1, name: 1 };
    case 'price_desc':
      return { price: -1, name: 1 };
    case 'name_asc':
      return { name: 1 };
    default:
      return { _id: 1 };
  }
};

// GET /api/products?category=&search=&sort=&page=1&limit=8
const getProducts = async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;
    const rawPage = parseInt(req.query.page, 10);
    const rawLimit = parseInt(req.query.limit, 10);

    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const limit =
      Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 100
        ? rawLimit
        : 8;

    const filter = {};

    if (category && typeof category === 'string') {
      const trimmedCategory = category.trim();
      if (
        trimmedCategory !== '' &&
        trimmedCategory.toLowerCase() !== 'all' &&
        ALLOWED_CATEGORIES.includes(trimmedCategory)
      ) {
        filter.category = trimmedCategory;
      } else if (
        trimmedCategory !== '' &&
        trimmedCategory.toLowerCase() !== 'all'
      ) {
        // Case-insensitive match against valid categories
        const matched = ALLOWED_CATEGORIES.find(
          (c) => c.toLowerCase() === trimmedCategory.toLowerCase()
        );
        filter.category = matched || trimmedCategory;
      }
    }

    if (search && typeof search === 'string') {
      const trimmedSearch = search.trim();
      if (trimmedSearch.length > 0) {
        const escaped = escapeRegex(trimmedSearch);
        filter.name = { $regex: escaped, $options: 'i' };
      }
    }

    const sortOption = getSortOption(sort);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortOption).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);

    const pages = total === 0 ? 1 : Math.ceil(total / limit);

    return res.status(200).json({
      items,
      total,
      page,
      pages,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getProducts };
