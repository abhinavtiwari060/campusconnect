import { Router } from 'express';
import {
  createCampusInfo,
  deleteCampusInfo,
  getCampusInfo,
  updateCampusInfo,
} from '../controllers/campusInfoController.js';
import {
  authenticate,
  authorize,
  requireDatabase,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase);

router.get('/', getCampusInfo);
router.post('/', authenticate, authorize('admin'), createCampusInfo);
router.put('/:id', authenticate, authorize('admin'), updateCampusInfo);
router.delete('/:id', authenticate, authorize('admin'), deleteCampusInfo);

export default router;
