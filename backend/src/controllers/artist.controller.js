import Artist from '../models/Artist.js';
import Song from '../models/Song.js';
import Album from '../models/Album.js';
import User from '../models/User.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta } from '../utils/index.js';

/** GET /api/artists */
export const getArtists = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.genre) filter.genres = req.query.genre;

  const sort = req.query.sort === 'popular' ? { monthlyListeners: -1 } : { name: 1 };

  const [artists, total] = await Promise.all([
    Artist.find(filter).populate('genres', 'name slug').sort(sort).skip(skip).limit(limit).lean({ virtuals: true }),
    Artist.countDocuments(filter),
  ]);

  return ok(res, artists, 'Artists fetched', pageMeta(page, limit, total));
});

/** GET /api/artists/popular */
export const getPopularArtists = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 8);
  const artists = await Artist.find().sort({ monthlyListeners: -1 }).limit(limit).lean({ virtuals: true });
  return ok(res, artists, 'Popular artists');
});

/**
 * GET /api/artists/:id
 * Accepts an ObjectId or a slug, and returns the artist with their songs/albums.
 */
export const getArtist = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = id.match(/^[0-9a-fA-F]{24}$/) ? { _id: id } : { slug: id };

  const artist = await Artist.findOne(query).populate('genres', 'name slug color').lean({ virtuals: true });
  if (!artist) throw ApiError.notFound('Artist not found');

  const [songs, albums] = await Promise.all([
    Song.find({ artist: artist._id })
      .populate('album', 'title cover')
      .sort({ plays: -1 })
      .limit(20)
      .lean(),
    Album.find({ artist: artist._id }).sort({ releaseDate: -1 }).lean(),
  ]);

  const isFollowing = req.user
    ? (artist.followers || []).some((f) => String(f) === String(req.user._id))
    : false;

  // followers can be a large array — send the count, not the ids.
  delete artist.followers;

  return ok(res, { ...artist, songs, albums, isFollowing });
});

/** POST /api/artists/:id/follow — toggles follow state. */
export const toggleFollow = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.id);
  if (!artist) throw ApiError.notFound('Artist not found');

  const userId = req.user._id;
  const isFollowing = artist.followers.some((f) => f.equals(userId));

  if (isFollowing) {
    await Promise.all([
      Artist.updateOne({ _id: artist._id }, { $pull: { followers: userId } }),
      User.updateOne({ _id: userId }, { $pull: { followedArtists: artist._id } }),
    ]);
  } else {
    await Promise.all([
      Artist.updateOne({ _id: artist._id }, { $addToSet: { followers: userId } }),
      User.updateOne({ _id: userId }, { $addToSet: { followedArtists: artist._id } }),
    ]);
  }

  const updated = await Artist.findById(artist._id).select('followers');
  return ok(
    res,
    { isFollowing: !isFollowing, followerCount: updated.followers.length },
    isFollowing ? 'Unfollowed' : 'Following'
  );
});

/** POST /api/artists  (admin) */
export const createArtist = asyncHandler(async (req, res) => {
  const { name, bio, genres, verified } = req.body;

  let image = { url: '', publicId: '' };
  if (req.file) image = await uploadFile(req.file, { folder: 'musicstream/artists', resourceType: 'image' });

  try {
    const artist = await Artist.create({
      name,
      bio,
      genres: parseArray(genres),
      verified: verified === 'true' || verified === true,
      image: image.url,
      imagePublicId: image.publicId,
      createdBy: req.user._id,
    });
    return created(res, artist, 'Artist created');
  } catch (err) {
    await destroyFile(image.publicId, 'image');
    throw err;
  }
});

/** PUT /api/artists/:id  (admin) */
export const updateArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.id);
  if (!artist) throw ApiError.notFound('Artist not found');

  if (req.body.name) artist.name = req.body.name;
  if (req.body.bio !== undefined) artist.bio = req.body.bio;
  if (req.body.genres !== undefined) artist.genres = parseArray(req.body.genres);
  if (req.body.verified !== undefined) {
    artist.verified = req.body.verified === 'true' || req.body.verified === true;
  }

  if (req.file) {
    const image = await uploadFile(req.file, { folder: 'musicstream/artists', resourceType: 'image' });
    await destroyFile(artist.imagePublicId, 'image');
    artist.image = image.url;
    artist.imagePublicId = image.publicId;
  }

  await artist.save();
  return ok(res, artist, 'Artist updated');
});

/** DELETE /api/artists/:id  (admin) — refuses while the artist still has songs. */
export const deleteArtist = asyncHandler(async (req, res) => {
  const artist = await Artist.findById(req.params.id);
  if (!artist) throw ApiError.notFound('Artist not found');

  const songCount = await Song.countDocuments({ artist: artist._id });
  if (songCount > 0) {
    throw ApiError.conflict(
      `Cannot delete: ${songCount} song(s) still reference this artist. Delete them first.`
    );
  }

  await destroyFile(artist.imagePublicId, 'image');
  await Album.deleteMany({ artist: artist._id });
  await artist.deleteOne();

  return ok(res, null, 'Artist deleted');
});

/** Accept either a JSON array, a comma-separated string, or an array. */
const parseArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return String(value).split(',').map((v) => v.trim()).filter(Boolean);
  }
};
