const createError = (status, message, errors = []) => {
  const err = new Error(message);
  err.status = status;
  err.errors = errors;
  return err;
};

const notFound = (req, res, next) => {
  next(createError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON', errors: [err.message] });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}`, errors: [err.message] });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }
  res.status(err.status || 500).json({
    message: err.message || 'Server error',
    errors: err.errors || [],
  });
};

module.exports = { createError, notFound, errorHandler };
