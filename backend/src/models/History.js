import mongoose from 'mongoose';

/**
 * Play history. Powers "Recently Played", "Continue Listening" and the
 * rule-based recommendation engine.
 */
const historySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    song: { type: mongoose.Schema.Types.ObjectId, ref: 'Song', required: true, index: true },
    playedAt: { type: Date, default: Date.now },
    /** Seconds actually listened — used to resume playback. */
    progress: { type: Number, default: 0, min: 0 },
    /** True once the track was played through to the end. */
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

historySchema.index({ user: 1, playedAt: -1 });
historySchema.index({ user: 1, song: 1, playedAt: -1 });

export default mongoose.model('History', historySchema);
