import mongoose from 'mongoose';

const albumSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Album title is required'], trim: true },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', required: true, index: true },
    genre: { type: mongoose.Schema.Types.ObjectId, ref: 'Genre' },
    type: { type: String, enum: ['album', 'single', 'ep', 'compilation'], default: 'album' },
    cover: { type: String, default: '' },
    coverPublicId: { type: String, default: '' },
    releaseDate: { type: Date, default: Date.now },
    description: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

/**
 * Songs are not stored as an array on the album — Song.album is the source of
 * truth, which keeps the two sides from drifting out of sync.
 */
albumSchema.virtual('songs', {
  ref: 'Song',
  localField: '_id',
  foreignField: 'album',
});

albumSchema.index({ title: 'text' });
albumSchema.index({ releaseDate: -1 });

export default mongoose.model('Album', albumSchema);
