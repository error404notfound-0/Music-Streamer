import crypto from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { ApiError, asyncHandler, ok, created } from '../utils/index.js';
import {
  issueTokens,
  rotateRefreshToken,
  revokeRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
} from '../services/token.service.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.service.js';

const googleClient = process.env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

/** Send the refresh token as an httpOnly cookie and the access token in the body. */
const sendAuth = (res, user, tokens, status = 200) => {
  res.cookie('refreshToken', tokens.refreshToken, refreshCookieOptions());
  return ok(res, { user, accessToken: tokens.accessToken }, 'Success', undefined, status);
};

/**
 * POST /api/auth/register
 * Creates a local account and emails a verification link.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.findOne({ email: email.toLowerCase() })) {
    throw ApiError.conflict('An account with that email already exists.');
  }

  const user = await User.create({ name, email, password, provider: 'local' });

  // Email verification is advisory here — accounts are usable immediately.
  const rawToken = crypto.randomBytes(32).toString('hex');
  user.verificationToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  await user.save({ validateBeforeSave: false });

  await sendVerificationEmail(user, `${process.env.CLIENT_URL}/verify-email?token=${rawToken}`);

  const tokens = await issueTokens(user);
  return sendAuth(res, user, tokens, 201);
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokens');
  // Same message for unknown email and wrong password — don't leak which accounts exist.
  if (!user || !(await user.matchPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password.');
  }

  const tokens = await issueTokens(user);
  return sendAuth(res, user, tokens);
});

/**
 * POST /api/auth/google
 * Verifies a Google ID token from the client and links or creates the account.
 */
export const googleLogin = asyncHandler(async (req, res) => {
  if (!googleClient) {
    throw ApiError.badRequest('Google login is not configured on this server (set GOOGLE_CLIENT_ID).');
  }

  const { credential } = req.body;
  if (!credential) throw ApiError.badRequest('Missing Google credential.');

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw ApiError.unauthorized('Invalid Google credential.');
  }

  const { sub: googleId, email, name, picture } = payload;
  let user = await User.findOne({ email: email.toLowerCase() }).select('+refreshTokens');

  if (user) {
    // Link Google to an existing local account on first Google sign-in.
    if (!user.googleId) {
      user.googleId = googleId;
      user.isVerified = true;
      if (!user.avatar) user.avatar = picture;
      await user.save({ validateBeforeSave: false });
    }
  } else {
    user = await User.create({
      name,
      email,
      googleId,
      avatar: picture,
      provider: 'google',
      isVerified: true,
    });
  }

  const tokens = await issueTokens(user);
  return sendAuth(res, user, tokens);
});

/**
 * POST /api/auth/refresh
 * Rotates the refresh token and returns a new access token.
 */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized('No refresh token provided.');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Refresh token is invalid or expired.');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) throw ApiError.unauthorized('Account no longer exists.');

  const tokens = await rotateRefreshToken(user, token);
  // Unknown-but-valid token => already rotated or revoked. Treat as compromised.
  if (!tokens) {
    await revokeRefreshToken(user);
    throw ApiError.unauthorized('Refresh token has been revoked. Please log in again.');
  }

  return sendAuth(res, user, tokens);
});

/** POST /api/auth/logout */
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      const user = await User.findById(decoded.sub).select('+refreshTokens');
      if (user) await revokeRefreshToken(user, token);
    } catch {
      /* already invalid — clearing the cookie is enough */
    }
  }
  res.clearCookie('refreshToken', { ...refreshCookieOptions(), maxAge: undefined });
  return ok(res, null, 'Logged out.');
});

/** GET /api/auth/profile */
export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('followedArtists', 'name image slug');
  return ok(res, user);
});

/**
 * POST /api/auth/forgot-password
 * Always responds identically so the endpoint can't be used to enumerate emails.
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (user) {
    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });
    await sendPasswordResetEmail(user, `${process.env.CLIENT_URL}/reset-password/${rawToken}`);
  }

  return ok(res, null, 'If that email is registered, a reset link has been sent.');
});

/** POST /api/auth/reset-password/:token */
export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+refreshTokens');

  if (!user) throw ApiError.badRequest('Reset link is invalid or has expired.');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  user.refreshTokens = []; // sign out every device after a password reset
  await user.save();

  return ok(res, null, 'Password updated. Please log in.');
});

/** GET /api/auth/verify-email?token= */
export const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(String(req.query.token || '')).digest('hex');
  const user = await User.findOne({ verificationToken: hashed });
  if (!user) throw ApiError.badRequest('Verification link is invalid.');

  user.isVerified = true;
  user.verificationToken = undefined;
  await user.save({ validateBeforeSave: false });

  return ok(res, null, 'Email verified.');
});

/** PUT /api/auth/change-password */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password +refreshTokens');

  if (!(await user.matchPassword(currentPassword))) {
    throw ApiError.unauthorized('Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  return ok(res, null, 'Password changed.');
});
