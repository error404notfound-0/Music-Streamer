import { Router } from 'express';
import { body } from 'express-validator';
import * as ctrl from '../controllers/user.controller.js';
import { protect } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

// Public plan catalogue (the Premium page renders before login).
router.get('/plans', ctrl.getPlans);

router.use(protect); // everything below requires a session

router.put('/profile', ctrl.updateProfile);
router.post('/avatar', uploadImage('image'), ctrl.uploadAvatar);

router.get('/subscription', ctrl.getSubscription);
router.post(
  '/subscribe',
  [body('plan').notEmpty().withMessage('A plan is required')],
  validate,
  ctrl.subscribe
);
router.delete('/subscription', ctrl.cancelSubscription);

export default router;
