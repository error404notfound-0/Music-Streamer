import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/index.js';

/** Extract a bearer token from the Authorization header or the auth cookie. */
const getToken = (req) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.split(' ')[1];
  return req.cookies?.accessToken || null;
};

/**
 * Require a valid access token. Attaches the live user document to req.user
 * (so a deleted/demoted account cannot keep using an unexpired token).
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = getToken(req);
  if (!token) throw ApiError.unauthorized('Not authenticated. Please log in.');

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (err) {
    throw ApiError.unauthorized(
      err.name === 'TokenExpiredError' ? 'Session expired. Please refresh.' : 'Invalid token.'
    );
  }

  const user = await User.findById(decoded.sub);
  if (!user) throw ApiError.unauthorized('The account for this token no longer exists.');

  req.user = user;
  next();
});

/**
 * Attach req.user when a token is present, but never reject.
 * Used on public endpoints that personalise their response when logged in.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = getToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = await User.findById(decoded.sub);
  } catch {
    req.user = undefined; // ignore bad tokens on public routes
  }
  next();
});

/** Restrict a route to the given roles: authorize('admin'). */
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`Requires role: ${roles.join(' or ')}`));
    }
    next();
  };

/** Gate premium-only functionality. Admins always pass. */
export const requirePremium = (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!req.user.hasPremium()) {
    return next(ApiError.forbidden('This feature requires a Premium subscription.'));
  }
  next();
};
