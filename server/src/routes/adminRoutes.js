import { Router } from 'express';
import { getAdminAnalytics } from '../controllers/adminController.js';
import {
  authenticate,
  authorize,
  requireDatabase,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, authenticate, authorize('admin'));

router.get('/analytics', getAdminAnalytics);

export default router;
