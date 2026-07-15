import Playlist from '../models/Playlist.js';
import Song from '../models/Song.js';
import { uploadFile, destroyFile } from '../config/cloudinary.js';
import { ApiError, asyncHandler, ok, created, getPagination, pageMeta } from '../utils/index.js';

const OWNER_SELECT = 'name avatar';

/**
 * GET /api/playlists
 * Public playlists by default; ?mine=true returns the caller's own (incl. private).
 */
export const getPlaylists = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  let filter = { isPublic: true };
  if (req.query.mine === 'true') {
    if (!req.user) throw ApiError.unauthorized('Log in to see your playlists.');
    filter = { owner: req.user._id };
  }
  if (req.query.featured === 'true') filter.isFeatured = true;

  const [playlists, total] = await Promise.all([
    Playlist.find(filter)
      .populate('owner', OWNER_SELECT)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean({ virtuals: true }),
    Playlist.countDocuments(filter),
  ]);

  return ok(res, playlists, 'Playlists fetched', pageMeta(page, limit, total));
});

/** GET /api/playlists/:id */
export const getPlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id)
    .populate('owner', OWNER_SELECT)
    .populate({
      path: 'songs',
      populate: [
        { path: 'artist', select: 'name slug' },
        { path: 'album', select: 'title cover' },
      ],
    })
    .lean({ virtuals: true });

  if (!playlist) throw ApiError.notFound('Playlist not found');

  const isOwner = req.user && String(playlist.owner._id) === String(req.user._id);
  if (!playlist.isPublic && !isOwner && req.user?.role !== 'admin') {
    throw ApiError.forbidden('This playlist is private.');
  }

  const totalDuration = (playlist.songs || []).reduce((sum, s) => sum + (s.duration || 0), 0);
  const isLiked = req.user
    ? (playlist.likes || []).some((l) => String(l) === String(req.user._id))
    : false;

  delete playlist.likes;
  return ok(res, { ...playlist, totalDuration, isLiked, isOwner });
});

/** POST /api/playlists */
export const createPlaylist = asyncHandler(async (req, res) => {
  const { name, description, isPublic, collaborative } = req.body;

  let cover = { url: '', publicId: '' };
  if (req.file) cover = await uploadFile(req.file, { folder: 'musicstream/playlists', resourceType: 'image' });

  const playlist = await Playlist.create({
    name,
    description,
    owner: req.user._id,
    isPublic: isPublic === undefined ? true : isPublic === 'true' || isPublic === true,
    collaborative: collaborative === 'true' || collaborative === true,
    cover: cover.url,
    coverPublicId: cover.publicId,
  });

  return created(res, playlist, 'Playlist created');
});

/** Load a playlist and assert the caller may edit it. */
const loadEditable = async (id, user) => {
  const playlist = await Playlist.findById(id);
  if (!playlist) throw ApiError.notFound('Playlist not found');
  if (!playlist.canEdit(user)) throw ApiError.forbidden('You cannot edit this playlist.');
  return playlist;
};

/** PUT /api/playlists/:id */
export const updatePlaylist = asyncHandler(async (req, res) => {
  const playlist = await loadEditable(req.params.id, req.user);

  if (req.body.name) playlist.name = req.body.name;
  if (req.body.description !== undefined) playlist.description = req.body.description;
  if (req.body.isPublic !== undefined) {
    playlist.isPublic = req.body.isPublic === 'true' || req.body.isPublic === true;
  }
  if (req.body.collaborative !== undefined) {
    playlist.collaborative = req.body.collaborative === 'true' || req.body.collaborative === true;
  }

  if (req.file) {
    const cover = await uploadFile(req.file, { folder: 'musicstream/playlists', resourceType: 'image' });
    await destroyFile(playlist.coverPublicId, 'image');
    playlist.cover = cover.url;
    playlist.coverPublicId = cover.publicId;
  }

  await playlist.save();
  return ok(res, playlist, 'Playlist updated');
});

/** DELETE /api/playlists/:id — owner or admin only (not collaborators). */
export const deletePlaylist = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw ApiError.notFound('Playlist not found');

  const isOwner = playlist.owner.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw ApiError.forbidden('Only the owner can delete this playlist.');
  }

  await destroyFile(playlist.coverPublicId, 'image');
  await playlist.deleteOne();
  return ok(res, null, 'Playlist deleted');
});

/** POST /api/playlists/:id/songs  { songId } */
export const addSong = asyncHandler(async (req, res) => {
  const playlist = await loadEditable(req.params.id, req.user);
  const { songId } = req.body;

  if (!(await Song.exists({ _id: songId }))) throw ApiError.notFound('Song not found');
  if (playlist.songs.some((s) => String(s) === String(songId))) {
    throw ApiError.conflict('That song is already in this playlist.');
  }

  playlist.songs.push(songId);
  await playlist.save();

  return ok(res, { songCount: playlist.songs.length }, 'Added to playlist');
});

/** DELETE /api/playlists/:id/songs/:songId */
export const removeSong = asyncHandler(async (req, res) => {
  const playlist = await loadEditable(req.params.id, req.user);

  const before = playlist.songs.length;
  playlist.songs = playlist.songs.filter((s) => String(s) !== String(req.params.songId));
  if (playlist.songs.length === before) throw ApiError.notFound('That song is not in this playlist.');

  await playlist.save();
  return ok(res, { songCount: playlist.songs.length }, 'Removed from playlist');
});

/** POST /api/playlists/:id/like — toggles. */
export const toggleLike = asyncHandler(async (req, res) => {
  const playlist = await Playlist.findById(req.params.id);
  if (!playlist) throw ApiError.notFound('Playlist not found');

  const userId = req.user._id;
  const liked = playlist.likes.some((l) => l.equals(userId));

  await Playlist.updateOne(
    { _id: playlist._id },
    liked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } }
  );

  const updated = await Playlist.findById(playlist._id).select('likes');
  return ok(res, { isLiked: !liked, likeCount: updated.likes.length }, liked ? 'Unliked' : 'Liked');
});
