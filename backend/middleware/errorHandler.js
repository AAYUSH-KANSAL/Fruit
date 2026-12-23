class ApiError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = Array.isArray(errors) ? errors : [errors];
  }
}

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  // Handle explicit ApiError
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      message: err.message,
      errors: err.errors,
    });
  }

  // Handle malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Invalid JSON request body',
      errors: [err.message],
    });
  }

  // Handle Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      message: `Invalid ${err.path}: ${err.value}`,
      errors: [err.message],
    });
  }

  // Handle Mongoose ValidationError
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      message: 'Validation failed',
      errors,
    });
  }

  console.error('Unhandled error:', err);
  return res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
    errors: [],
  });
};

module.exports = { ApiError, notFoundHandler, errorHandler };
