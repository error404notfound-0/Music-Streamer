import Song from '../models/Song.js';
import Artist from '../models/Artist.js';
import Album from '../models/Album.js';
import Playlist from '../models/Playlist.js';
import { asyncHandler, ok, escapeRegex } from '../utils/index.js';

/**
 * GET /api/search?q=&type=all|songs|artists|albums|playlists&limit=
 *
 * Uses a prefix regex rather than the text index so live/as-you-type search
 * matches partial words ("bil" -> "Billie"), which a text index will not do.
 * The input is escaped before it reaches the RegExp.
 */
export const search = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const type = req.query.type || 'all';
  const limit = Math.min(20, parseInt(req.query.limit, 10) || 8);

  if (q.length < 1) {
    return ok(res, { songs: [], artists: [], albums: [], playlists: [] }, 'Empty query');
  }

  const rx = new RegExp(escapeRegex(q), 'i');
  const want = (t) => type === 'all' || type === t;

  const [songs, artists, albums, playlists] = await Promise.all([
    want('songs')
      ? Song.find({ title: rx })
          .populate('artist', 'name slug')
          .populate('album', 'title cover')
          .sort({ plays: -1 })
          .limit(limit)
          .lean()
      : [],
    want('artists')
      ? Artist.find({ name: rx }).sort({ monthlyListeners: -1 }).limit(limit).lean({ virtuals: true })
      : [],
    want('albums')
      ? Album.find({ title: rx }).populate('artist', 'name slug').limit(limit).lean()
      : [],
    want('playlists')
      ? Playlist.find({ name: rx, isPublic: true }).populate('owner', 'name').limit(limit).lean({ virtuals: true })
      : [],
  ]);

  const total = songs.length + artists.length + albums.length + playlists.length;
  return ok(res, { songs, artists, albums, playlists, total }, `${total} result(s) for "${q}"`);
});

/**
 * GET /api/search/suggestions?q=
 * Lightweight autocomplete — titles/names only, for the search dropdown.
 */
export const suggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 1) return ok(res, []);

  const rx = new RegExp('^' + escapeRegex(q), 'i'); // prefix match keeps this index-friendly

  const [songs, artists] = await Promise.all([
    Song.find({ title: rx }).select('title').limit(5).lean(),
    Artist.find({ name: rx }).select('name').limit(3).lean(),
  ]);

  const items = [
    ...songs.map((s) => ({ text: s.title, type: 'song', id: s._id })),
    ...artists.map((a) => ({ text: a.name, type: 'artist', id: a._id })),
  ];

  return ok(res, items, 'Suggestions');
});
