import mongoose from 'mongoose';

const playlistSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Playlist name is required'], trim: true, maxlength: 80 },
    description: { type: String, default: '', maxlength: 300 },
    cover: { type: String, default: '' },
    coverPublicId: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    isPublic: { type: Boolean, default: true },
    collaborative: { type: Boolean, default: false },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    /** Editorial playlists (seeded/admin-made) surface on the Home page. */
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

playlistSchema.virtual('songCount').get(function songCount() {
  return this.songs?.length ?? 0;
});

playlistSchema.virtual('likeCount').get(function likeCount() {
  return this.likes?.length ?? 0;
});

/** True if the user may modify this playlist. */
playlistSchema.methods.canEdit = function canEdit(user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (this.owner.equals(user._id)) return true;
  return this.collaborative && this.isPublic;
};

playlistSchema.index({ name: 'text' });

export default mongoose.model('Playlist', playlistSchema);
