import { Router } from 'express';
import {
  getCurrentUser,
  loginUser,
  registerStudent,
} from '../controllers/authController.js';
import { authenticate, requireDatabase } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60_000,
  maxRequests: 60,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.',
});

router.use(requireDatabase);

router.post('/register', authLimiter, registerStudent);
router.post('/login', authLimiter, loginUser);
router.get('/me', authenticate, getCurrentUser);

export default router;
