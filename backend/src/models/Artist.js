import mongoose from 'mongoose';
import slugify from 'slugify';

const artistSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Artist name is required'], trim: true, unique: true },
    slug: { type: String, unique: true, index: true },
    bio: { type: String, default: '', maxlength: 2000 },
    image: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    genres: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Genre' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    monthlyListeners: { type: Number, default: 0, min: 0 },
    verified: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

artistSchema.pre('validate', function setSlug(next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  next();
});

/** Exposed instead of the full followers array, which can be huge. */
artistSchema.virtual('followerCount').get(function followerCount() {
  return this.followers?.length ?? 0;
});

artistSchema.index({ name: 'text', bio: 'text' });

export default mongoose.model('Artist', artistSchema);
