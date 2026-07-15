import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * Media storage abstraction.
 *
 * If Cloudinary credentials are present in the environment, files go to Cloudinary.
 * Otherwise they fall back to local disk (./uploads) so the app is fully runnable
 * before you have Cloudinary set up. Both paths return the same shape:
 *   { url, publicId }
 */

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');

export const isCloudinaryEnabled = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

if (isCloudinaryEnabled()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * Upload a Multer memory-storage file.
 * @param {{buffer: Buffer, originalname: string, mimetype: string}} file
 * @param {{folder?: string, resourceType?: 'image'|'video'|'auto'}} opts
 *        Cloudinary stores audio under the "video" resource type.
 * @returns {Promise<{url: string, publicId: string}>}
 */
export const uploadFile = async (file, { folder = 'musicstream', resourceType = 'auto' } = {}) => {
  if (!file?.buffer) throw new Error('uploadFile: no file buffer provided');

  if (!isCloudinaryEnabled()) return uploadToDisk(file, folder);

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (err, result) => {
        if (err) return reject(err);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    streamifier.createReadStream(file.buffer).pipe(stream);
  });
};

/** Remove a previously uploaded asset. Safe to call with a falsy id. */
export const destroyFile = async (publicId, resourceType = 'image') => {
  if (!publicId) return;

  if (publicId.startsWith('local:')) {
    const filename = publicId.slice('local:'.length);
    // Guard against path traversal via a crafted publicId.
    const target = path.resolve(UPLOAD_DIR, path.basename(filename));
    await fs.unlink(target).catch(() => {});
    return;
  }

  if (!isCloudinaryEnabled()) return;
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType }).catch(() => {});
};

/** Local-disk fallback used when Cloudinary is not configured. */
const uploadToDisk = async (file, folder) => {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(file.originalname) || '';
  const name = `${folder.replace(/\W/g, '_')}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  // Served statically by app.js at /uploads
  return { url: `/uploads/${name}`, publicId: `local:${name}` };
};

export default cloudinary;
