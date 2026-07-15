import User from '../models/User.js';
import Song from '../models/Song.js';
import Artist from '../models/Artist.js';
import Album from '../models/Album.js';
import Genre from '../models/Genre.js';
import Playlist from '../models/Playlist.js';
import History from '../models/History.js';
import Favorite from '../models/Favorite.js';
import Subscription from '../models/Subscription.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta, escapeRegex } from '../utils/index.js';

/* ----------------------------- Dashboard ----------------------------- */

/** GET /api/admin/stats — headline counters for the dashboard tiles. */
export const getStats = asyncHandler(async (_req, res) => {
  const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [users, songs, artists, albums, playlists, premiumUsers, newUsers, playsAgg, revenueAgg] =
    await Promise.all([
      User.countDocuments(),
      Song.countDocuments(),
      Artist.countDocuments(),
      Album.countDocuments(),
      Playlist.countDocuments(),
      User.countDocuments({ isPremium: true }),
      User.countDocuments({ createdAt: { $gte: monthAgo } }),
      Song.aggregate([{ $group: { _id: null, total: { $sum: '$plays' } } }]),
      Subscription.aggregate([
        { $match: { status: { $in: ['active', 'cancelled'] } } },
        { $group: { _id: null, total: { $sum: '$price' } } },
      ]),
    ]);

  const totalUsers = users || 1; // avoid divide-by-zero on a fresh install

  return ok(res, {
    users,
    songs,
    artists,
    albums,
    playlists,
    premiumUsers,
    newUsersThisMonth: newUsers,
    totalPlays: playsAgg[0]?.total || 0,
    totalRevenue: Number((revenueAgg[0]?.total || 0).toFixed(2)),
    conversionRate: Number(((premiumUsers / totalUsers) * 100).toFixed(1)),
  });
});

/**
 * GET /api/admin/analytics — time series + breakdowns for the charts.
 * ?days=30
 */
export const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, parseInt(req.query.days, 10) || 30);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [playsOverTime, signupsOverTime, genreBreakdown, topSongs, topArtists, revenueByPlan] =
    await Promise.all([
      History.aggregate([
        { $match: { playedAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$playedAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Song.aggregate([
        { $group: { _id: '$genre', songs: { $sum: 1 }, plays: { $sum: '$plays' } } },
        { $lookup: { from: 'genres', localField: '_id', foreignField: '_id', as: 'genre' } },
        { $unwind: { path: '$genre', preserveNullAndEmptyArrays: true } },
        { $project: { name: { $ifNull: ['$genre.name', 'Uncategorised'] }, songs: 1, plays: 1 } },
        { $sort: { plays: -1 } },
      ]),
      Song.find().populate('artist', 'name').sort({ plays: -1 }).limit(10).select('title plays cover').lean(),
      Artist.find().sort({ monthlyListeners: -1 }).limit(10).select('name monthlyListeners image').lean(),
      Subscription.aggregate([
        { $group: { _id: '$plan', revenue: { $sum: '$price' }, count: { $sum: 1 } } },
        { $sort: { revenue: -1 } },
      ]),
    ]);

  return ok(res, {
    playsOverTime: playsOverTime.map((d) => ({ date: d._id, plays: d.count })),
    signupsOverTime: signupsOverTime.map((d) => ({ date: d._id, users: d.count })),
    genreBreakdown,
    topSongs,
    topArtists,
    revenueByPlan,
  });
});

/* ------------------------------- Users ------------------------------- */

/** GET /api/admin/users?q=&role= */
export const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.role) filter.role = req.query.role;
  if (req.query.premium === 'true') filter.isPremium = true;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return ok(res, users, 'Users fetched', pageMeta(page, limit, total));
});

/** PUT /api/admin/users/:id  { role, isPremium } */
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  // Guard against an admin stripping their own access and locking everyone out.
  if (user._id.equals(req.user._id) && req.body.role && req.body.role !== 'admin') {
    throw ApiError.badRequest('You cannot demote your own admin account.');
  }

  if (req.body.role) user.role = req.body.role;
  if (req.body.isPremium !== undefined) {
    user.isPremium = req.body.isPremium === true || req.body.isPremium === 'true';
    user.premiumUntil = user.isPremium ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) : null;
  }

  await user.save({ validateBeforeSave: false });
  return ok(res, user, 'User updated');
});

/** DELETE /api/admin/users/:id */
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user._id.equals(req.user._id)) throw ApiError.badRequest('You cannot delete your own account.');

  // Remove everything owned by this user so nothing dangles.
  await Promise.all([
    Playlist.deleteMany({ owner: user._id }),
    Favorite.deleteMany({ user: user._id }),
    History.deleteMany({ user: user._id }),
    Subscription.deleteMany({ user: user._id }),
    Artist.updateMany({ followers: user._id }, { $pull: { followers: user._id } }),
    destroyFile(user.avatarPublicId, 'image'),
  ]);

  await user.deleteOne();
  return ok(res, null, 'User deleted');
});

/* ------------------------------ Genres ------------------------------- */

/** GET /api/genres — public. */
export const getGenres = asyncHandler(async (_req, res) => {
  const genres = await Genre.find().sort({ name: 1 }).lean();

  // Attach song counts so the Browse tiles can show "N songs".
  const counts = await Song.aggregate([{ $group: { _id: '$genre', count: { $sum: 1 } } }]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  return ok(
    res,
    genres.map((g) => ({ ...g, songCount: countMap.get(String(g._id)) || 0 })),
    'Genres'
  );
});

/** POST /api/genres  (admin) */
export const createGenre = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;

  let image = { url: '', publicId: '' };
  if (req.file) image = await uploadFile(req.file, { folder: 'musicstream/genres', resourceType: 'image' });

  const genre = await Genre.create({ name, description, color, image: image.url });
  return created(res, genre, 'Genre created');
});

/** PUT /api/genres/:id  (admin) */
export const updateGenre = asyncHandler(async (req, res) => {
  const genre = await Genre.findById(req.params.id);
  if (!genre) throw ApiError.notFound('Genre not found');

  ['name', 'description', 'color'].forEach((f) => {
    if (req.body[f] !== undefined && req.body[f] !== '') genre[f] = req.body[f];
  });

  await genre.save();
  return ok(res, genre, 'Genre updated');
});

/** DELETE /api/genres/:id  (admin) */
export const deleteGenre = asyncHandler(async (req, res) => {
  const genre = await Genre.findById(req.params.id);
  if (!genre) throw ApiError.notFound('Genre not found');

  const songCount = await Song.countDocuments({ genre: genre._id });
  if (songCount > 0) {
    throw ApiError.conflict(`Cannot delete: ${songCount} song(s) use this genre.`);
  }

  await genre.deleteOne();
  return ok(res, null, 'Genre deleted');
});
