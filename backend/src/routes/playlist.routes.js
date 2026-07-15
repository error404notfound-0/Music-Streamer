import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/playlist.controller.js';
import { protect, optionalAuth } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.get('/', optionalAuth, ctrl.getPlaylists);
router.get('/:id', optionalAuth, ctrl.getPlaylist);

router.post(
  '/',
  protect,
  uploadImage('cover'),
  [body('name').trim().notEmpty().withMessage('Playlist name is required').isLength({ max: 80 })],
  validate,
  ctrl.createPlaylist
);

router.put('/:id', protect, uploadImage('cover'), ctrl.updatePlaylist);
router.delete('/:id', protect, ctrl.deletePlaylist);

router.post(
  '/:id/songs',
  protect,
  [body('songId').isMongoId().withMessage('A valid songId is required')],
  validate,
  ctrl.addSong
);
router.delete('/:id/songs/:songId', protect, ctrl.removeSong);
router.post('/:id/like', protect, ctrl.toggleLike);

export default router;
