import { Router } from 'express';
import {
  analyzeComplaint,
  chatAssistant,
} from '../controllers/aiController.js';
import { authenticate, requireDatabase } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadOptionalImage } from '../middleware/uploadMiddleware.js';

const router = Router();

const aiAnalyzeLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  message: 'Too many complaint analysis requests. Please wait a minute before trying again.',
});

const aiChatLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 25,
  message: 'Too many AI assistant messages. Please wait a minute before sending another message.',
});

router.use(requireDatabase, authenticate);

router.post('/analyze', aiAnalyzeLimiter, uploadOptionalImage('image'), analyzeComplaint);
router.post('/chat', aiChatLimiter, chatAssistant);

export default router;
