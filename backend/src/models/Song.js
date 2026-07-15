import mongoose from 'mongoose';

const songSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Song title is required'], trim: true },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'Artist', required: true, index: true },
    album: { type: mongoose.Schema.Types.ObjectId, ref: 'Album', default: null, index: true },
    genre: { type: mongoose.Schema.Types.ObjectId, ref: 'Genre', index: true },

    audioUrl: { type: String, required: [true, 'Audio file is required'] },
    audioPublicId: { type: String, default: '' },
    cover: { type: String, default: '' },
    coverPublicId: { type: String, default: '' },

    /** Duration in seconds. */
    duration: { type: Number, required: true, min: 1 },
    plays: { type: Number, default: 0, min: 0, index: true },
    likesCount: { type: Number, default: 0, min: 0 },

    /** Timestamped lines power the live-lyrics panel; time is seconds. */
    lyrics: [
      {
        _id: false,
        time: { type: Number, default: 0 },
        text: { type: String, default: '' },
      },
    ],

    releaseDate: { type: Date, default: Date.now },
    /** Premium-only tracks are blocked for free users at the stream endpoint. */
    isPremium: { type: Boolean, default: false },
    isDownloadable: { type: Boolean, default: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Weighted text index so title matches outrank lyric matches in search.
songSchema.index({ title: 'text' }, { weights: { title: 10 } });
songSchema.index({ createdAt: -1 });
songSchema.index({ plays: -1, createdAt: -1 });

export default mongoose.model('Song', songSchema);
