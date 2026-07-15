import multer from 'multer';
import { ApiError } from '../utils/index.js';

/**
 * Multer memory storage — buffers are handed straight to Cloudinary (or the
 * local-disk fallback), so no temp files are left on the server.
 */

const AUDIO_MIME = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/aac', 'audio/x-m4a'];
const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'image/gif'];

const fileFilter = (req, file, cb) => {
  const isAudioField = file.fieldname === 'audio';
  const allowed = isAudioField ? AUDIO_MIME : IMAGE_MIME;

  if (!allowed.includes(file.mimetype)) {
    return cb(
      ApiError.badRequest(
        `Invalid file type for "${file.fieldname}": ${file.mimetype}. Allowed: ${allowed.join(', ')}`
      ),
      false
    );
  }
  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB — covers a typical MP3
    files: 2,
  },
});

/** Song upload: one audio file + optional cover image. */
export const uploadSongFiles = upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'cover', maxCount: 1 },
]);

/** Single image (avatar, artist image, album/playlist cover). */
export const uploadImage = (field = 'image') => upload.single(field);

export default upload;
