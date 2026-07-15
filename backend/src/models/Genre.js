import mongoose from 'mongoose';
import slugify from 'slugify';

const genreSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Genre name is required'], unique: true, trim: true },
    slug: { type: String, unique: true, index: true },
    description: { type: String, default: '' },
    // Tailwind-friendly gradient used by the Browse page tiles
    color: { type: String, default: '#1DB954' },
    image: { type: String, default: '' },
  },
  { timestamps: true }
);

genreSchema.pre('validate', function setSlug(next) {
  if (this.isModified('name')) this.slug = slugify(this.name, { lower: true, strict: true });
  next();
});

export default mongoose.model('Genre', genreSchema);
