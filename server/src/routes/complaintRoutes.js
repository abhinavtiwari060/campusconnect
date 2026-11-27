import { Router } from 'express';
import {
  createComplaint,
  getAllComplaints,
  getComplaintDetails,
  getMyComplaints,
  updateComplaintStatus,
} from '../controllers/complaintController.js';
import {
  authenticate,
  authorize,
  requireDatabase,
} from '../middleware/authMiddleware.js';
import { uploadOptionalImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.post('/', uploadOptionalImage('image'), createComplaint);
router.get('/my', getMyComplaints);
router.get('/', authorize('admin'), getAllComplaints);
router.get('/:id', getComplaintDetails);
router.patch('/:id/status', authorize('admin'), updateComplaintStatus);

export default router;
