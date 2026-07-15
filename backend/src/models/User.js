import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      minlength: [8, 'Password must be at least 8 characters'],
      // Never returned by default — must be explicitly .select('+password')
      select: false,
    },
    avatar: { type: String, default: '' },
    avatarPublicId: { type: String, default: '' },

    // Role-based access control
    role: { type: String, enum: ['user', 'admin'], default: 'user' },

    // Premium entitlement (mirrored from the active Subscription)
    isPremium: { type: Boolean, default: false },
    premiumUntil: { type: Date, default: null },

    // Auth provider
    provider: { type: String, enum: ['local', 'google'], default: 'local' },
    googleId: { type: String, default: null },

    isVerified: { type: Boolean, default: false },
    verificationToken: { type: String, select: false },

    resetPasswordToken: { type: String, select: false },
    resetPasswordExpire: { type: Date, select: false },

    // Hashed refresh tokens for rotation/revocation (supports multiple devices)
    refreshTokens: { type: [String], default: [], select: false },

    followedArtists: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Artist' }],
    settings: {
      language: { type: String, default: 'en' },
      theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      notifications: { type: Boolean, default: true },
      audioQuality: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.refreshTokens;
        delete ret.verificationToken;
        delete ret.resetPasswordToken;
        delete ret.resetPasswordExpire;
        return ret;
      },
    },
  }
);

// Google accounts have no local password; require one only for local signups.
userSchema.path('password').required(function required() {
  return this.provider === 'local';
}, 'Password is required');

/** Hash the password whenever it is set or changed. */
userSchema.pre('save', async function preSave(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

/** Compare a plaintext candidate against the stored hash. */
userSchema.methods.matchPassword = function matchPassword(candidate) {
  if (!this.password) return false; // OAuth-only account
  return bcrypt.compare(candidate, this.password);
};

/** Create a one-time reset token; only its hash is stored. */
userSchema.methods.createPasswordResetToken = function createPasswordResetToken() {
  const raw = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(raw).digest('hex');
  this.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
  return raw;
};

/** True when the user currently has an active premium entitlement. */
userSchema.methods.hasPremium = function hasPremium() {
  if (this.role === 'admin') return true;
  return Boolean(this.isPremium && (!this.premiumUntil || this.premiumUntil > new Date()));
};

userSchema.index({ googleId: 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
