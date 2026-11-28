import { Router } from 'express';
import {
  addClassroomSchedule,
  cancelClassroomSchedule,
  createClassroom,
  deleteClassroom,
  deleteClassroomSchedule,
  getClassroomsAvailability,
  getClassroomSchedules,
  restoreClassroomSchedule,
  updateClassroom,
  updateClassroomSchedule,
} from '../controllers/classroomController.js';
import {
  authenticate,
  authorize,
  requireDatabase,
} from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireDatabase, authenticate);

router.get('/', getClassroomsAvailability);
router.get('/:id/schedules', getClassroomSchedules);

router.post('/', authorize('admin'), createClassroom);
router.put('/:id', authorize('admin'), updateClassroom);
router.delete('/:id', authorize('admin'), deleteClassroom);

router.post('/:id/schedules', authorize('admin'), addClassroomSchedule);
router.put('/schedules/:scheduleId', authorize('admin'), updateClassroomSchedule);
router.patch('/schedules/:scheduleId/cancel', authorize('admin'), cancelClassroomSchedule);
router.patch('/schedules/:scheduleId/restore', authorize('admin'), restoreClassroomSchedule);
router.delete('/schedules/:scheduleId', authorize('admin'), deleteClassroomSchedule);

export default router;
