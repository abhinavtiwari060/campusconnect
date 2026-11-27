import { Router } from 'express';
import {
  createLostFoundItem,
  flagLostFoundItem,
  getLostFoundItems,
  getLostFoundMatches,
  removeLostFoundItem,
  requestLostFoundConnect,
  updateLostFoundStatus,
} from '../controllers/lostFoundController.js';
import {
  authenticate,
  authorize,
  requireDatabase,
} from '../middleware/authMiddleware.js';
import { uploadOptionalImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.get('/', getLostFoundItems);
router.post('/', uploadOptionalImage('image'), createLostFoundItem);
router.post('/:id/connect', requestLostFoundConnect);
router.post('/:id/flag', flagLostFoundItem);
router.get('/:id/matches', getLostFoundMatches);
router.patch('/:id/status', updateLostFoundStatus);
router.delete('/:id', authorize('admin'), removeLostFoundItem);

export default router;
