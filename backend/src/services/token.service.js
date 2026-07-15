import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

/**
 * Access/refresh token issuance and rotation.
 *
 * Refresh tokens are stored on the user as SHA-256 hashes, so a database leak
 * does not hand out usable sessions. Each login adds one hash; each refresh
 * rotates it (old hash removed, new one added), which also gives us
 * revoke-on-logout and multi-device support.
 */

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const signAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });

export const signRefreshToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
  });

export const verifyRefreshToken = (token) => jwt.verify(token, process.env.JWT_REFRESH_SECRET);

/** Issue a fresh pair and persist the refresh hash against the user. */
export const issueTokens = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokens = [...(user.refreshTokens || []), hash(refreshToken)].slice(-5); // cap devices
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

/** Swap a used refresh token for a new pair. Returns null if it isn't recognised. */
export const rotateRefreshToken = async (user, oldToken) => {
  const oldHash = hash(oldToken);
  if (!user.refreshTokens?.includes(oldHash)) return null;

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokens = user.refreshTokens.filter((t) => t !== oldHash).concat(hash(refreshToken));
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

/** Revoke one device (logout) or all devices. */
export const revokeRefreshToken = async (user, token = null) => {
  user.refreshTokens = token ? (user.refreshTokens || []).filter((t) => t !== hash(token)) : [];
  await user.save({ validateBeforeSave: false });
};

/** httpOnly cookie options for the refresh token. */
export const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  // Frontend (Vercel) and backend (Render) are cross-site in production.
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
});
