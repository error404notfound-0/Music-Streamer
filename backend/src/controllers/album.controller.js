import Album from '../models/Album.js';
import Song from '../models/Song.js';
import Favorite from '../models/Favorite.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta } from '../utils/index.js';

/** GET /api/albums */
export const getAlbums = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.artist) filter.artist = req.query.artist;
  if (req.query.genre) filter.genre = req.query.genre;
  if (req.query.type) filter.type = req.query.type;

  const [albums, total] = await Promise.all([
    Album.find(filter)
      .populate('artist', 'name slug image')
      .populate('genre', 'name slug')
      .sort({ releaseDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Album.countDocuments(filter),
  ]);

  return ok(res, albums, 'Albums fetched', pageMeta(page, limit, total));
});

/** GET /api/albums/:id — includes the track list. */
export const getAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id)
    .populate('artist', 'name slug image verified')
    .populate('genre', 'name slug color')
    .lean();
  if (!album) throw ApiError.notFound('Album not found');

  const songs = await Song.find({ album: album._id })
    .populate('artist', 'name slug')
    .sort({ createdAt: 1 })
    .lean();

  const totalDuration = songs.reduce((sum, s) => sum + (s.duration || 0), 0);

  const isFavorite = req.user
    ? Boolean(await Favorite.exists({ user: req.user._id, itemType: 'Album', item: album._id }))
    : false;

  return ok(res, { ...album, songs, totalDuration, songCount: songs.length, isFavorite });
});

/** POST /api/albums  (admin) */
export const createAlbum = asyncHandler(async (req, res) => {
  const { title, artist, genre, type, releaseDate, description } = req.body;

  let cover = { url: '', publicId: '' };
  if (req.file) cover = await uploadFile(req.file, { folder: 'musicstream/albums', resourceType: 'image' });

  try {
    const album = await Album.create({
      title,
      artist,
      genre: genre || undefined,
      type: type || 'album',
      releaseDate: releaseDate || Date.now(),
      description,
      cover: cover.url,
      coverPublicId: cover.publicId,
      createdBy: req.user._id,
    });
    await album.populate('artist', 'name slug');
    return created(res, album, 'Album created');
  } catch (err) {
    await destroyFile(cover.publicId, 'image');
    throw err;
  }
});

/** PUT /api/albums/:id  (admin) */
export const updateAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) throw ApiError.notFound('Album not found');

  ['title', 'artist', 'genre', 'type', 'releaseDate', 'description'].forEach((f) => {
    if (req.body[f] !== undefined && req.body[f] !== '') album[f] = req.body[f];
  });

  if (req.file) {
    const cover = await uploadFile(req.file, { folder: 'musicstream/albums', resourceType: 'image' });
    await destroyFile(album.coverPublicId, 'image');
    album.cover = cover.url;
    album.coverPublicId = cover.publicId;
  }

  await album.save();
  return ok(res, album, 'Album updated');
});

/** DELETE /api/albums/:id  (admin) — songs survive, they just lose the album link. */
export const deleteAlbum = asyncHandler(async (req, res) => {
  const album = await Album.findById(req.params.id);
  if (!album) throw ApiError.notFound('Album not found');

  await destroyFile(album.coverPublicId, 'image');
  await Song.updateMany({ album: album._id }, { $set: { album: null } });
  await Favorite.deleteMany({ itemType: 'Album', item: album._id });
  await album.deleteOne();

  return ok(res, null, 'Album deleted');
});
