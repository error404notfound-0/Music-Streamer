import { Router } from 'express';
import { body } from 'express-validator';

import authRoutes from './auth.routes.js';
import songRoutes from './song.routes.js';
import artistRoutes from './artist.routes.js';
import albumRoutes from './album.routes.js';
import playlistRoutes from './playlist.routes.js';
import userRoutes from './user.routes.js';

import * as searchCtrl from '../controllers/search.controller.js';
import * as userCtrl from '../controllers/user.controller.js';
import * as adminCtrl from '../controllers/admin.controller.js';

import { protect, authorize } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

/* ------------------------- Resource routers ------------------------- */
router.use('/auth', authRoutes);
router.use('/songs', songRoutes);
router.use('/artists', artistRoutes);
router.use('/albums', albumRoutes);
router.use('/playlists', playlistRoutes);
router.use('/users', userRoutes);

/* ------------------------------ Search ------------------------------ */
router.get('/search', searchCtrl.search);
router.get('/search/suggestions', searchCtrl.suggestions);

/* ---------------------------- Favorites ----------------------------- */
router.get('/favorites', protect, userCtrl.getFavorites);
router.post(
  '/favorites',
  protect,
  [
    body('itemType').notEmpty().withMessage('itemType is required'),
    body('itemId').isMongoId().withMessage('A valid itemId is required'),
  ],
  validate,
  userCtrl.toggleFavorite
);
router.delete('/favorites/:id', protect, userCtrl.removeFavorite);

/* ----------------------------- History ------------------------------ */
router.get('/history', protect, userCtrl.getHistory);
router.get('/history/continue', protect, userCtrl.getContinueListening);
router.post(
  '/history',
  protect,
  [body('songId').isMongoId().withMessage('A valid songId is required')],
  validate,
  userCtrl.addHistory
);
router.delete('/history', protect, userCtrl.clearHistory);

/* ------------------------------ Genres ------------------------------ */
router.get('/genres', adminCtrl.getGenres);
router.post(
  '/genres',
  protect,
  authorize('admin'),
  uploadImage('image'),
  [body('name').trim().notEmpty().withMessage('Genre name is required')],
  validate,
  adminCtrl.createGenre
);
router.put('/genres/:id', protect, authorize('admin'), adminCtrl.updateGenre);
router.delete('/genres/:id', protect, authorize('admin'), adminCtrl.deleteGenre);

/* ------------------------------ Admin ------------------------------- */
const admin = Router();
admin.use(protect, authorize('admin')); // every admin route is gated here

admin.get('/stats', adminCtrl.getStats);
admin.get('/analytics', adminCtrl.getAnalytics);
admin.get('/users', adminCtrl.getUsers);
admin.put('/users/:id', adminCtrl.updateUser);
admin.delete('/users/:id', adminCtrl.deleteUser);

router.use('/admin', admin);

/* ----------------------------- Health ------------------------------- */
router.get('/health', (_req, res) =>
  res.json({ success: true, status: 'ok', uptime: process.uptime(), timestamp: new Date() })
);

export default router;
