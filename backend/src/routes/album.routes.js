import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/album.controller.js';
import { protect, optionalAuth, authorize } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.get('/', ctrl.getAlbums);
router.get('/:id', optionalAuth, ctrl.getAlbum);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadImage('cover'),
  [
    body('title').trim().notEmpty().withMessage('Album title is required'),
    body('artist').isMongoId().withMessage('A valid artist is required'),
  ],
  validate,
  ctrl.createAlbum
);

router.put('/:id', protect, authorize('admin'), uploadImage('cover'), ctrl.updateAlbum);
router.delete('/:id', protect, authorize('admin'), ctrl.deleteAlbum);

export default router;
