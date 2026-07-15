import multer from 'multer';
import { ApiError } from '../utils/index.js';

/** 404 handler for unmatched routes. */
export const notFound = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Central error handler. Translates Mongoose/JWT/Multer failures into clean
 * JSON. Stack traces are only exposed outside production.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity (4 args)
export const errorHandler = (err, _req, res, _next) => {
  let error = err;

  // Mongoose: bad ObjectId
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  // Mongoose: schema validation
  if (err.name === 'ValidationError') {
    error = ApiError.badRequest(
      'Validation failed',
      Object.values(err.errors).map((e) => e.message)
    );
  }

  // Mongo: duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] ?? 'field';
    error = ApiError.conflict(`That ${field} is already taken.`);
  }

  // Multer: upload problems
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : `Upload error: ${err.message}`;
    error = ApiError.badRequest(msg);
  }

  const statusCode = error.statusCode || 500;
  const message = error.isOperational ? error.message : 'Something went wrong on our end.';

  // Unexpected (non-operational) errors are worth logging in full.
  if (statusCode >= 500) console.error('[error]', err);

  res.status(statusCode).json({
    success: false,
    message,
    ...(error.details && { errors: error.details }),
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};
