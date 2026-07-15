import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/artist.controller.js';
import { protect, optionalAuth, authorize } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.get('/popular', ctrl.getPopularArtists);
router.get('/', ctrl.getArtists);
router.get('/:id', optionalAuth, ctrl.getArtist);
router.post('/:id/follow', protect, ctrl.toggleFollow);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadImage('image'),
  [body('name').trim().notEmpty().withMessage('Artist name is required')],
  validate,
  ctrl.createArtist
);

router.put('/:id', protect, authorize('admin'), uploadImage('image'), ctrl.updateArtist);
router.delete('/:id', protect, authorize('admin'), ctrl.deleteArtist);

export default router;
