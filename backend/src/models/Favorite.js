import mongoose from 'mongoose';

/**
 * Polymorphic favourites: one collection covers liked songs, albums, artists
 * and playlists via a dynamic reference (refPath).
 */
const favoriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemType: {
      type: String,
      required: true,
      enum: ['Song', 'Album', 'Artist', 'Playlist'],
    },
    item: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'itemType',
    },
  },
  { timestamps: true }
);

// A user can like a given item exactly once.
favoriteSchema.index({ user: 1, itemType: 1, item: 1 }, { unique: true });
favoriteSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Favorite', favoriteSchema);
