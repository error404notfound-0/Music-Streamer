import mongoose from 'mongoose';
import Song from '../models/Song.js';
import Album from '../models/Album.js';
import History from '../models/History.js';
import Favorite from '../models/Favorite.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta } from '../utils/index.js';

const POPULATE = [
  { path: 'artist', select: 'name image slug verified' },
  { path: 'album', select: 'title cover' },
  { path: 'genre', select: 'name slug color' },
];

/**
 * GET /api/songs
 * Supports ?genre= &artist= &album= &sort=newest|popular|title &page= &limit=
 */
export const getSongs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.genre) filter.genre = req.query.genre;
  if (req.query.artist) filter.artist = req.query.artist;
  if (req.query.album) filter.album = req.query.album;

  const sortMap = {
    newest: { createdAt: -1 },
    popular: { plays: -1, createdAt: -1 },
    title: { title: 1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.newest;

  const [songs, total] = await Promise.all([
    Song.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit).lean(),
    Song.countDocuments(filter),
  ]);

  return ok(res, songs, 'Songs fetched', pageMeta(page, limit, total));
});

/** GET /api/songs/trending — most played in the last 30 days. */
export const getTrending = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Rank by recent play events rather than lifetime plays, so "trending" moves.
  const trending = await History.aggregate([
    { $match: { playedAt: { $gte: since } } },
    { $group: { _id: '$song', recentPlays: { $sum: 1 } } },
    { $sort: { recentPlays: -1 } },
    { $limit: limit },
  ]);

  const ids = trending.map((t) => t._id);
  let songs = await Song.find({ _id: { $in: ids } }).populate(POPULATE).lean();

  // Preserve aggregation order and attach the recent count.
  const rank = new Map(trending.map((t, i) => [String(t._id), { i, recentPlays: t.recentPlays }]));
  songs.sort((a, b) => rank.get(String(a._id)).i - rank.get(String(b._id)).i);
  songs = songs.map((s) => ({ ...s, recentPlays: rank.get(String(s._id)).recentPlays }));

  // Cold start: no play history yet, fall back to newest tracks.
  if (songs.length === 0) {
    songs = await Song.find().populate(POPULATE).sort({ plays: -1, createdAt: -1 }).limit(limit).lean();
  }

  return ok(res, songs, 'Trending songs');
});

/** GET /api/songs/new-releases */
export const getNewReleases = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
  const songs = await Song.find().populate(POPULATE).sort({ releaseDate: -1 }).limit(limit).lean();
  return ok(res, songs, 'New releases');
});

/**
 * GET /api/songs/recommended
 * Rule-based recommendations: find the genres/artists the user actually plays,
 * then surface popular tracks from those that they haven't heard yet.
 * (Deliberately not "AI" — see README.)
 */
export const getRecommended = asyncHandler(async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 12);
  const userId = req.user._id;

  const played = await History.find({ user: userId }).select('song').limit(200).lean();
  const playedIds = played.map((h) => h.song);

  // No history: fall back to globally popular tracks.
  if (playedIds.length === 0) {
    const popular = await Song.find().populate(POPULATE).sort({ plays: -1 }).limit(limit).lean();
    return ok(res, popular, 'Popular picks to get you started');
  }

  const taste = await Song.aggregate([
    { $match: { _id: { $in: playedIds } } },
    {
      $group: {
        _id: null,
        genres: { $addToSet: '$genre' },
        artists: { $addToSet: '$artist' },
      },
    },
  ]);

  const { genres = [], artists = [] } = taste[0] || {};

  const recommended = await Song.find({
    _id: { $nin: playedIds },
    $or: [{ genre: { $in: genres } }, { artist: { $in: artists } }],
  })
    .populate(POPULATE)
    .sort({ plays: -1 })
    .limit(limit)
    .lean();

  return ok(res, recommended, 'Recommended for you');
});

/** GET /api/songs/:id */
export const getSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id).populate(POPULATE).lean();
  if (!song) throw ApiError.notFound('Song not found');

  if (req.user) {
    song.isFavorite = Boolean(
      await Favorite.exists({ user: req.user._id, itemType: 'Song', item: song._id })
    );
  }
  return ok(res, song);
});

/**
 * POST /api/songs/:id/play
 * Records a play and returns the stream URL. Premium tracks are gated here —
 * the client never receives a URL it isn't entitled to.
 */
export const playSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw ApiError.notFound('Song not found');

  if (song.isPremium && !req.user.hasPremium()) {
    throw ApiError.forbidden('This track is available to Premium members only.');
  }

  await Song.updateOne({ _id: song._id }, { $inc: { plays: 1 } });
  await History.create({ user: req.user._id, song: song._id, playedAt: new Date() });

  return ok(res, { audioUrl: song.audioUrl, duration: song.duration }, 'Stream ready');
});

/**
 * POST /api/songs  (admin)
 * multipart/form-data: audio (required), cover (optional) + metadata fields.
 */
export const createSong = asyncHandler(async (req, res) => {
  const audioFile = req.files?.audio?.[0];
  const coverFile = req.files?.cover?.[0];
  if (!audioFile) throw ApiError.badRequest('An audio file is required.');

  const { title, artist, album, genre, duration, isPremium, releaseDate, lyrics } = req.body;

  // Cloudinary classifies audio under the "video" resource type.
  const audio = await uploadFile(audioFile, { folder: 'musicstream/audio', resourceType: 'video' });
  const cover = coverFile
    ? await uploadFile(coverFile, { folder: 'musicstream/covers', resourceType: 'image' })
    : { url: '', publicId: '' };

  try {
    const song = await Song.create({
      title,
      artist,
      album: album || null,
      genre: genre || undefined,
      duration: Number(duration),
      audioUrl: audio.url,
      audioPublicId: audio.publicId,
      cover: cover.url,
      coverPublicId: cover.publicId,
      isPremium: isPremium === 'true' || isPremium === true,
      releaseDate: releaseDate || Date.now(),
      lyrics: parseLyrics(lyrics),
      uploadedBy: req.user._id,
    });

    await song.populate(POPULATE);
    return created(res, song, 'Song uploaded');
  } catch (err) {
    // Don't strand orphaned media if the DB write fails.
    await destroyFile(audio.publicId, 'video');
    await destroyFile(cover.publicId, 'image');
    throw err;
  }
});

/** PUT /api/songs/:id  (admin) */
export const updateSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw ApiError.notFound('Song not found');

  const fields = ['title', 'artist', 'album', 'genre', 'duration', 'releaseDate'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined && req.body[f] !== '') song[f] = req.body[f];
  });
  if (req.body.isPremium !== undefined) {
    song.isPremium = req.body.isPremium === 'true' || req.body.isPremium === true;
  }
  if (req.body.lyrics !== undefined) song.lyrics = parseLyrics(req.body.lyrics);

  // Replacing the cover removes the old asset.
  const coverFile = req.files?.cover?.[0];
  if (coverFile) {
    const cover = await uploadFile(coverFile, { folder: 'musicstream/covers', resourceType: 'image' });
    await destroyFile(song.coverPublicId, 'image');
    song.cover = cover.url;
    song.coverPublicId = cover.publicId;
  }

  await song.save();
  await song.populate(POPULATE);
  return ok(res, song, 'Song updated');
});

/** DELETE /api/songs/:id  (admin) */
export const deleteSong = asyncHandler(async (req, res) => {
  const song = await Song.findById(req.params.id);
  if (!song) throw ApiError.notFound('Song not found');

  await Promise.all([
    destroyFile(song.audioPublicId, 'video'),
    destroyFile(song.coverPublicId, 'image'),
  ]);

  // Clean up references so playlists/history don't point at a dead song.
  await Promise.all([
    Favorite.deleteMany({ itemType: 'Song', item: song._id }),
    History.deleteMany({ song: song._id }),
    mongoose.model('Playlist').updateMany({ songs: song._id }, { $pull: { songs: song._id } }),
  ]);

  await song.deleteOne();
  return ok(res, null, 'Song deleted');
});

/**
 * Accepts either LRC-style text ("[00:12.50] line") or a JSON array of
 * { time, text } and normalises it to the schema shape.
 */
const parseLyrics = (input) => {
  if (!input) return [];
  if (Array.isArray(input)) return input;

  try {
    const parsed = JSON.parse(input);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    /* not JSON — treat as LRC/plain text below */
  }

  return String(input)
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => {
      const match = line.match(/^\[(\d{1,2}):(\d{2})(?:[.:](\d{1,2}))?\]\s*(.*)$/);
      if (!match) return { time: 0, text: line.trim() };
      const [, mm, ss, cs, text] = match;
      return {
        time: Number(mm) * 60 + Number(ss) + (cs ? Number(cs) / 100 : 0),
        text: text.trim(),
      };
    });
};
