import User from '../models/User.js';
import Favorite from '../models/Favorite.js';
import History from '../models/History.js';
import Subscription, { PLANS } from '../models/Subscription.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta } from '../utils/index.js';

/* ------------------------------ Profile ------------------------------ */

/** PUT /api/users/profile */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const { name, settings } = req.body;

  if (name) user.name = name;
  if (settings) {
    const parsed = typeof settings === 'string' ? JSON.parse(settings) : settings;
    user.settings = { ...user.settings.toObject(), ...parsed };
  }

  await user.save();
  return ok(res, user, 'Profile updated');
});

/** POST /api/users/avatar — multipart field: "image" */
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No image uploaded.');

  const user = await User.findById(req.user._id);
  const image = await uploadFile(req.file, { folder: 'musicstream/avatars', resourceType: 'image' });

  await destroyFile(user.avatarPublicId, 'image');
  user.avatar = image.url;
  user.avatarPublicId = image.publicId;
  await user.save({ validateBeforeSave: false });

  return ok(res, { avatar: user.avatar }, 'Avatar updated');
});

/* ----------------------------- Favorites ----------------------------- */

/**
 * POST /api/favorites  { itemType, itemId }
 * Idempotent toggle: liking an already-liked item unlikes it.
 */
export const toggleFavorite = asyncHandler(async (req, res) => {
  const { itemType, itemId } = req.body;

  if (!['Song', 'Album', 'Artist', 'Playlist'].includes(itemType)) {
    throw ApiError.badRequest('itemType must be Song, Album, Artist or Playlist.');
  }

  const existing = await Favorite.findOne({ user: req.user._id, itemType, item: itemId });

  if (existing) {
    await existing.deleteOne();
    return ok(res, { isFavorite: false }, 'Removed from your library');
  }

  await Favorite.create({ user: req.user._id, itemType, item: itemId });
  return created(res, { isFavorite: true }, 'Added to your library');
});

/** GET /api/favorites?itemType=Song */
export const getFavorites = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };
  if (req.query.itemType) filter.itemType = req.query.itemType;

  const [favorites, total] = await Promise.all([
    Favorite.find(filter)
      .populate({
        path: 'item',
        populate: { path: 'artist', select: 'name slug' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Favorite.countDocuments(filter),
  ]);

  // Drop rows whose target was deleted before the cleanup ran.
  const items = favorites.filter((f) => f.item);

  return ok(res, items, 'Favorites fetched', pageMeta(page, limit, total));
});

/** DELETE /api/favorites/:id — id is the favorite document id. */
export const removeFavorite = asyncHandler(async (req, res) => {
  const favorite = await Favorite.findOne({ _id: req.params.id, user: req.user._id });
  if (!favorite) throw ApiError.notFound('Favorite not found');

  await favorite.deleteOne();
  return ok(res, null, 'Removed from your library');
});

/* ------------------------------ History ------------------------------ */

/**
 * GET /api/history
 * Deduplicated to the most recent play per song, newest first.
 */
export const getHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);

  const rows = await History.aggregate([
    { $match: { user: req.user._id } },
    { $sort: { playedAt: -1 } },
    {
      $group: {
        _id: '$song',
        playedAt: { $first: '$playedAt' },
        progress: { $first: '$progress' },
        completed: { $first: '$completed' },
      },
    },
    { $sort: { playedAt: -1 } },
    { $limit: limit },
  ]);

  const populated = await History.populate(rows, {
    path: '_id',
    model: 'Song',
    populate: [
      { path: 'artist', select: 'name slug' },
      { path: 'album', select: 'title cover' },
    ],
  });

  const items = populated
    .filter((r) => r._id)
    .map((r) => ({ song: r._id, playedAt: r.playedAt, progress: r.progress, completed: r.completed }));

  return ok(res, items, 'Recently played');
});

/**
 * POST /api/history  { songId, progress, completed }
 * Called periodically by the player so "Continue Listening" can resume.
 */
export const addHistory = asyncHandler(async (req, res) => {
  const { songId, progress = 0, completed = false } = req.body;

  // Collapse rapid updates for the same track into one row (5-minute window).
  const recent = await History.findOne({
    user: req.user._id,
    song: songId,
    playedAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) },
  }).sort({ playedAt: -1 });

  if (recent) {
    recent.progress = progress;
    recent.completed = completed || recent.completed;
    recent.playedAt = new Date();
    await recent.save();
    return ok(res, recent, 'History updated');
  }

  const entry = await History.create({ user: req.user._id, song: songId, progress, completed });
  return created(res, entry, 'History recorded');
});

/** GET /api/history/continue — partially played tracks worth resuming. */
export const getContinueListening = asyncHandler(async (req, res) => {
  const rows = await History.find({
    user: req.user._id,
    completed: false,
    progress: { $gt: 30 }, // ignore accidental taps
  })
    .populate({ path: 'song', populate: { path: 'artist', select: 'name slug' } })
    .sort({ playedAt: -1 })
    .limit(10)
    .lean();

  return ok(res, rows.filter((r) => r.song), 'Continue listening');
});

/** DELETE /api/history */
export const clearHistory = asyncHandler(async (req, res) => {
  await History.deleteMany({ user: req.user._id });
  return ok(res, null, 'History cleared');
});

/* --------------------------- Subscriptions --------------------------- */

/** GET /api/users/plans — public plan catalogue for the Premium page. */
export const getPlans = asyncHandler(async (_req, res) =>
  ok(
    res,
    Object.entries(PLANS).map(([id, p]) => ({ id, ...p })),
    'Plans'
  )
);

/**
 * POST /api/users/subscribe  { plan }
 * Mock checkout — no payment provider is wired up. It marks the user premium so
 * the entitlement logic is exercisable end-to-end. See README before shipping.
 */
export const subscribe = asyncHandler(async (req, res) => {
  const { plan } = req.body;
  const config = PLANS[plan];
  if (!config || plan === 'free') throw ApiError.badRequest('Choose a valid paid plan.');

  const endDate = new Date();
  endDate.setMonth(endDate.getMonth() + config.months);

  await Subscription.updateMany(
    { user: req.user._id, status: 'active' },
    { $set: { status: 'cancelled' } }
  );

  const subscription = await Subscription.create({
    user: req.user._id,
    plan,
    price: config.price,
    endDate,
    paymentProvider: 'mock',
    paymentId: `mock_${Date.now()}`,
  });

  await User.updateOne(
    { _id: req.user._id },
    { $set: { isPremium: true, premiumUntil: endDate } }
  );

  return created(res, subscription, `You're on ${config.name} 🎉`);
});

/** GET /api/users/subscription */
export const getSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ user: req.user._id, status: 'active' }).lean();
  return ok(res, subscription);
});

/** DELETE /api/users/subscription — cancels, keeps access until the period ends. */
export const cancelSubscription = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ user: req.user._id, status: 'active' });
  if (!subscription) throw ApiError.notFound('No active subscription.');

  subscription.status = 'cancelled';
  subscription.autoRenew = false;
  await subscription.save();

  return ok(res, subscription, 'Subscription cancelled. Access continues until the period ends.');
});
