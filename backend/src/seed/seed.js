/**
 * Database seeder.
 *
 *   npm run seed            # wipe + insert demo data
 *   npm run seed:destroy    # wipe only
 *
 * Audio points at Kevin MacLeod tracks (incompetech.com), released under
 * Creative Commons BY — they are real, streamable MP3s, so the player works
 * immediately without uploading anything. Cover art uses picsum.photos.
 * Replace both with your own media before going live.
 */
import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Artist from '../models/Artist.js';
import Album from '../models/Album.js';
import Genre from '../models/Genre.js';
import Song from '../models/Song.js';
import Playlist from '../models/Playlist.js';
import History from '../models/History.js';
import Favorite from '../models/Favorite.js';
import Subscription from '../models/Subscription.js';

const cover = (seed) => `https://picsum.photos/seed/${seed}/640/640`;

const GENRES = [
  { name: 'Electronic', color: '#8B5CF6', description: 'Synths, beats and everything in between.' },
  { name: 'Rock', color: '#EF4444', description: 'Guitars turned up.' },
  { name: 'Jazz', color: '#F59E0B', description: 'Improvisation and swing.' },
  { name: 'Classical', color: '#3B82F6', description: 'Orchestral and chamber works.' },
  { name: 'Hip Hop', color: '#10B981', description: 'Beats, bars and flow.' },
  { name: 'Ambient', color: '#06B6D4', description: 'Space to think.' },
];

const ARTISTS = [
  { name: 'Kevin MacLeod', bio: 'Prolific composer of royalty-free music, spanning dozens of genres.', genre: 'Electronic', listeners: 1_240_000, verified: true },
  { name: 'Neon Circuit', bio: 'Synthwave duo channelling late-night drives and arcade glow.', genre: 'Electronic', listeners: 890_000, verified: true },
  { name: 'The Gravel Road', bio: 'Four-piece rock band with a fondness for loud amplifiers.', genre: 'Rock', listeners: 640_000, verified: false },
  { name: 'Blue Note Collective', bio: 'A rotating cast of jazz players recording live to tape.', genre: 'Jazz', listeners: 320_000, verified: true },
  { name: 'Aurora Strings', bio: 'Chamber ensemble reinterpreting the classical canon.', genre: 'Classical', listeners: 210_000, verified: false },
  { name: 'Static Bloom', bio: 'Ambient producer building slow, wide soundscapes.', genre: 'Ambient', listeners: 155_000, verified: false },
];

// Real CC-BY MP3s from incompetech.com
const SONGS = [
  { title: 'Cipher',              artist: 'Kevin MacLeod',        genre: 'Electronic', duration: 240, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Cipher.mp3' },
  { title: 'Impact Moderato',     artist: 'Kevin MacLeod',        genre: 'Classical',  duration: 137, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Impact%20Moderato.mp3' },
  { title: 'Feelin Good',         artist: 'Blue Note Collective', genre: 'Jazz',       duration: 158, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Feelin%20Good.mp3' },
  { title: 'Local Forecast',      artist: 'Static Bloom',         genre: 'Ambient',    duration: 160, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Local%20Forecast.mp3' },
  { title: 'Enter the Party',     artist: 'Neon Circuit',         genre: 'Electronic', duration: 120, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Enter%20the%20Party.mp3' },
  { title: 'Deuces',              artist: 'The Gravel Road',      genre: 'Rock',       duration: 132, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Deuces.mp3' },
  { title: 'Cattails',            artist: 'Aurora Strings',       genre: 'Classical',  duration: 189, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Cattails.mp3' },
  { title: 'Bounce',              artist: 'Neon Circuit',         genre: 'Hip Hop',    duration: 145, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Bounce.mp3' },
  { title: 'Digital Lemonade',    artist: 'Kevin MacLeod',        genre: 'Electronic', duration: 178, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Digital%20Lemonade.mp3' },
  { title: 'Wallpaper',           artist: 'Static Bloom',         genre: 'Ambient',    duration: 143, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Wallpaper.mp3' },
  { title: 'Salty Ditty',         artist: 'The Gravel Road',      genre: 'Rock',       duration: 121, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Salty%20Ditty.mp3' },
  { title: 'Sneaky Snitch',       artist: 'Blue Note Collective', genre: 'Jazz',       duration: 154, url: 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Sneaky%20Snitch.mp3' },
];

const LYRICS = [
  { time: 0, text: '♪ Instrumental ♪' },
  { time: 12, text: 'Lyrics are stored as timestamped lines' },
  { time: 24, text: 'so the player can highlight the current one' },
  { time: 36, text: 'as the track plays.' },
  { time: 48, text: '♪' },
];

const destroy = async () => {
  await Promise.all([
    User.deleteMany(), Artist.deleteMany(), Album.deleteMany(), Genre.deleteMany(),
    Song.deleteMany(), Playlist.deleteMany(), History.deleteMany(),
    Favorite.deleteMany(), Subscription.deleteMany(),
  ]);
  console.log('[seed] All collections cleared.');
};

const seed = async () => {
  await destroy();

  /* ---------- Genres ---------- */
  const genres = await Genre.create(GENRES.map((g) => ({ ...g, image: cover(g.name) })));
  const genreBy = Object.fromEntries(genres.map((g) => [g.name, g]));
  console.log(`[seed] ${genres.length} genres`);

  /* ---------- Users ---------- */
  // Passwords are hashed by the User pre-save hook, so create() (not insertMany).
  const admin = await User.create({
    name: 'Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@musicstream.app',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
    role: 'admin',
    isVerified: true,
    isPremium: true,
  });

  const premiumUser = await User.create({
    name: 'Priya Premium',
    email: 'premium@musicstream.app',
    password: 'Password@123',
    isVerified: true,
    isPremium: true,
    premiumUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
  });

  const freeUser = await User.create({
    name: 'Sam Free',
    email: 'user@musicstream.app',
    password: 'Password@123',
    isVerified: true,
  });

  console.log('[seed] 3 users (admin / premium / free)');

  /* ---------- Artists ---------- */
  const artists = await Artist.create(
    ARTISTS.map((a) => ({
      name: a.name,
      bio: a.bio,
      image: cover(a.name),
      coverImage: cover(`${a.name}-cover`),
      genres: [genreBy[a.genre]._id],
      monthlyListeners: a.listeners,
      verified: a.verified,
      createdBy: admin._id,
      followers: [premiumUser._id],
    }))
  );
  const artistBy = Object.fromEntries(artists.map((a) => [a.name, a]));
  console.log(`[seed] ${artists.length} artists`);

  /* ---------- Albums (one per artist) ---------- */
  const albums = await Album.create(
    ARTISTS.map((a, i) => ({
      title: `${a.name.split(' ')[0]} Sessions`,
      artist: artistBy[a.name]._id,
      genre: genreBy[a.genre]._id,
      type: 'album',
      cover: cover(`album-${i}`),
      releaseDate: new Date(Date.now() - i * 45 * 24 * 60 * 60 * 1000),
      description: `A selection of work from ${a.name}.`,
      createdBy: admin._id,
    }))
  );
  const albumByArtist = Object.fromEntries(albums.map((al) => [String(al.artist), al]));
  console.log(`[seed] ${albums.length} albums`);

  /* ---------- Songs ---------- */
  const songs = await Song.create(
    SONGS.map((s, i) => {
      const artist = artistBy[s.artist];
      return {
        title: s.title,
        artist: artist._id,
        album: albumByArtist[String(artist._id)]?._id ?? null,
        genre: genreBy[s.genre]._id,
        audioUrl: s.url,
        cover: cover(`song-${i}`),
        duration: s.duration,
        plays: Math.floor(Math.random() * 50_000) + 500,
        lyrics: LYRICS,
        // Make a couple of tracks premium so the paywall is demonstrable.
        isPremium: i % 6 === 5,
        releaseDate: new Date(Date.now() - i * 12 * 24 * 60 * 60 * 1000),
        uploadedBy: admin._id,
      };
    })
  );
  console.log(`[seed] ${songs.length} songs (${songs.filter((s) => s.isPremium).length} premium)`);

  /* ---------- Playlists ---------- */
  await Playlist.create([
    {
      name: 'Today’s Top Hits',
      description: 'The tracks everyone is playing right now.',
      owner: admin._id,
      songs: songs.slice(0, 6).map((s) => s._id),
      cover: cover('playlist-top'),
      isFeatured: true,
      likes: [premiumUser._id, freeUser._id],
    },
    {
      name: 'Focus Flow',
      description: 'Ambient and instrumental music for deep work.',
      owner: admin._id,
      songs: songs.filter((s) => ['Ambient', 'Classical'].includes(
        genres.find((g) => g._id.equals(s.genre))?.name
      )).map((s) => s._id),
      cover: cover('playlist-focus'),
      isFeatured: true,
    },
    {
      name: 'My Road Trip Mix',
      description: 'Windows down, volume up.',
      owner: premiumUser._id,
      songs: songs.slice(4, 9).map((s) => s._id),
      cover: cover('playlist-road'),
      isPublic: true,
    },
  ]);
  console.log('[seed] 3 playlists');

  /* ---------- History (drives Recently Played + recommendations) ---------- */
  const history = [];
  songs.slice(0, 8).forEach((song, i) => {
    history.push({
      user: premiumUser._id,
      song: song._id,
      playedAt: new Date(Date.now() - i * 3 * 60 * 60 * 1000),
      progress: i === 2 ? 65 : song.duration, // one partially played -> Continue Listening
      completed: i !== 2,
    });
  });
  await History.create(history);
  console.log(`[seed] ${history.length} history entries`);

  /* ---------- Favorites ---------- */
  await Favorite.create([
    ...songs.slice(0, 4).map((s) => ({ user: premiumUser._id, itemType: 'Song', item: s._id })),
    { user: premiumUser._id, itemType: 'Album', item: albums[0]._id },
    { user: premiumUser._id, itemType: 'Artist', item: artists[0]._id },
    { user: freeUser._id, itemType: 'Song', item: songs[5]._id },
  ]);
  console.log('[seed] 7 favorites');

  /* ---------- Subscription ---------- */
  await Subscription.create({
    user: premiumUser._id,
    plan: 'premium_yearly',
    price: 99.99,
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    paymentProvider: 'mock',
    paymentId: 'mock_seed',
  });

  console.log(`
[seed] Done. Log in with:
  admin@musicstream.app    / ${process.env.SEED_ADMIN_PASSWORD || 'Admin@123'}   (admin)
  premium@musicstream.app  / Password@123                (premium, has history)
  user@musicstream.app     / Password@123                (free)
`);
};

const run = async () => {
  try {
    await connectDB();
    if (process.argv.includes('--destroy')) await destroy();
    else await seed();
  } catch (err) {
    console.error('[seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
    await mongoose.connection.close();
  }
};

run();
