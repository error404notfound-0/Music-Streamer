import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/song.controller.js';
import { protect, optionalAuth, authorize } from '../middlewares/auth.js';
import { uploadSongFiles } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// Static paths must be declared before "/:id" or they'd be swallowed by it.
router.get('/trending', ctrl.getTrending);
router.get('/new-releases', ctrl.getNewReleases);
router.get('/recommended', protect, ctrl.getRecommended);

router.get('/', ctrl.getSongs);
router.get('/:id', optionalAuth, ctrl.getSong);
router.post('/:id/play', protect, ctrl.playSong);

router.post(
  '/',
  protect,
  authorize('admin'),
  uploadSongFiles,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('artist').isMongoId().withMessage('A valid artist is required'),
    body('duration').isFloat({ min: 1 }).withMessage('Duration (seconds) is required'),
  ],
  validate,
  ctrl.createSong
);

router.put('/:id', protect, authorize('admin'), uploadSongFiles, ctrl.updateSong);
router.delete('/:id', protect, authorize('admin'), ctrl.deleteSong);

export default router;
