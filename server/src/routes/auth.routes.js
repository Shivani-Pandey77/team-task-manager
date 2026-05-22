import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { signup, login, me } from '../controllers/auth.controller.js';

const router = Router();

router.post(
  '/signup',
  body('name').isString().trim().isLength({ min: 1, max: 80 }).withMessage('name 1–80 chars'),
  body('email').isEmail().withMessage('valid email required').normalizeEmail(),
  body('password').isString().isLength({ min: 8 }).withMessage('password ≥ 8 chars'),
  validate,
  signup,
);

router.post(
  '/login',
  body('email').isEmail().withMessage('valid email required').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('password required'),
  validate,
  login,
);

router.get('/me', requireAuth, me);

export default router;
