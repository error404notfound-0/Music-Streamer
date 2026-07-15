/**
 * Shared helpers: typed errors, async wrapper, response envelope, pagination.
 */

/** Operational error carrying an HTTP status code. */
export class ApiError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg = 'Bad request', details) { return new ApiError(400, msg, details); }
  static unauthorized(msg = 'Not authenticated') { return new ApiError(401, msg); }
  static forbidden(msg = 'Not authorized') { return new ApiError(403, msg); }
  static notFound(msg = 'Resource not found') { return new ApiError(404, msg); }
  static conflict(msg = 'Conflict') { return new ApiError(409, msg); }
}

/**
 * Wraps an async route handler so rejected promises reach the error middleware
 * instead of hanging the request.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/** Consistent success envelope: { success, message, data, meta }. */
export const ok = (res, data = null, message = 'OK', meta = undefined, status = 200) =>
  res.status(status).json({ success: true, message, data, ...(meta && { meta }) });

export const created = (res, data, message = 'Created') => ok(res, data, message, undefined, 201);

/** Normalize ?page=&limit= into safe skip/limit values. */
export const getPagination = (query, defaultLimit = 20, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

/** Build the meta block for a paginated list response. */
export const pageMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit) || 0,
  hasNextPage: page * limit < total,
});

/** Escape user input before using it inside a RegExp (prevents ReDoS / injection). */
export const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
