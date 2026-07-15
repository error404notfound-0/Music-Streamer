import { validationResult } from 'express-validator';
import { ApiError } from '../utils/index.js';

/**
 * Collect express-validator results and fail fast with a 400 listing every
 * problem, so the client can highlight all bad fields at once.
 */
export const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((e) => e.msg);
  next(ApiError.badRequest('Validation failed', details));
};
