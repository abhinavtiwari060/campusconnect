import mongoose from 'mongoose';
import { Classroom } from '../models/Classroom.js';
import { ClassroomSchedule } from '../models/ClassroomSchedule.js';
import {
  calculateClassroomAvailability,
  filterAndSummarizeClassrooms,
  resolveReferenceTime,
  TIMETABLE_DISCLAIMER,
} from '../services/classroomAvailabilityService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  validateClassroomInput,
  validateClassroomScheduleInput,
} from '../utils/validators.js';

async function assertNoScheduleOverlap({
  classroomId,
  dayOfWeek,
  startMinutes,
  endMinutes,
  excludeScheduleId = null,
}) {
  const existingSlots = await ClassroomSchedule.find({
    classroomId,
    dayOfWeek,
    status: 'Scheduled',
  });

  const conflict = existingSlots.find((slot) => {
    if (excludeScheduleId && String(slot._id) === String(excludeScheduleId)) {
      return false;
    }
    return startMinutes < slot.endMinutes && endMinutes > slot.startMinutes;
  });

  if (conflict) {
    throw new AppError(
      `Time slot conflicts with "${conflict.courseName}" (${conflict.startTime} - ${conflict.endTime}).`,
      409
    );
  }
}

export const getClassroomsAvailability = asyncHandler(async (req, res) => {
  const {
    building,
    floor,
    minAvailableMinutes,
    status,
    search,
    dayOfWeek,
    time,
    tzOffsetMinutes,
  } = req.query;

  const referenceTime = resolveReferenceTime({
    dayOfWeek,
    time,
    tzOffsetMinutes,
  });

  const classrooms = await Classroom.find({ isActive: true }).sort({
    building: 1,
    floor: 1,
    roomCode: 1,
  });

  const classroomIds = classrooms.map((room) => room._id);
  const schedules =
    classroomIds.length > 0
      ? await ClassroomSchedule.find({ classroomId: { $in: classroomIds } }).sort({
          dayOfWeek: 1,
          startMinutes: 1,
        })
      : [];

  const schedulesByRoom = new Map();
  for (const slot of schedules) {
    const key = String(slot.classroomId);
    if (!schedulesByRoom.has(key)) {
      schedulesByRoom.set(key, []);
    }
    schedulesByRoom.get(key).push(slot);
  }

  const calculated = classrooms.map((room) =>
    calculateClassroomAvailability(
      room,
      schedulesByRoom.get(String(room._id)) || [],
      referenceTime
    )
  );

  const result = filterAndSummarizeClassrooms(calculated, {
    building,
    floor,
    minAvailableMinutes,
    status,
    search,
  });

  return sendSuccess(res, {
    ...result,
    referenceTime,
    disclaimer: TIMETABLE_DISCLAIMER,
  });
});

export const getClassroomSchedules = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid classroom ID.', 400);
  }

  const classroom = await Classroom.findById(id);
  if (!classroom) {
    throw new AppError('Classroom not found.', 404);
  }

  const schedules = await ClassroomSchedule.find({ classroomId: classroom._id }).sort({
    dayOfWeek: 1,
    startMinutes: 1,
  });

  return sendSuccess(res, {
    classroom,
    schedules,
    hasTimetable: schedules.length > 0,
    disclaimer: TIMETABLE_DISCLAIMER,
  });
});

export const createClassroom = asyncHandler(async (req, res) => {
  const input = validateClassroomInput(req.body);

  const existing = await Classroom.findOne({ roomCode: input.roomCode });
  if (existing) {
    throw new AppError(`Classroom code "${input.roomCode}" already exists.`, 409);
  }

  const classroom = await Classroom.create({
    ...input,
    createdBy: req.user._id,
  });

  return sendSuccess(
    res,
    {
      message: 'Classroom created.',
      classroom,
    },
    201
  );
});

export const updateClassroom = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid classroom ID.', 400);
  }

  const input = validateClassroomInput(req.body);

  const duplicate = await Classroom.findOne({
    roomCode: input.roomCode,
    _id: { $ne: id },
  });
  if (duplicate) {
    throw new AppError(`Classroom code "${input.roomCode}" already exists.`, 409);
  }

  const classroom = await Classroom.findByIdAndUpdate(
    id,
    { $set: input },
    { new: true, runValidators: true }
  );

  if (!classroom) {
    throw new AppError('Classroom not found.', 404);
  }

  return sendSuccess(res, {
    message: 'Classroom updated.',
    classroom,
  });
});

export const deleteClassroom = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid classroom ID.', 400);
  }

  const deleted = await Classroom.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Classroom not found.', 404);
  }

  await ClassroomSchedule.deleteMany({ classroomId: deleted._id });

  return sendSuccess(res, {
    message: 'Classroom and its schedules removed.',
  });
});

export const addClassroomSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid classroom ID.', 400);
  }

  const classroom = await Classroom.findById(id);
  if (!classroom) {
    throw new AppError('Classroom not found.', 404);
  }

  const input = validateClassroomScheduleInput(req.body);

  if (input.status === 'Scheduled') {
    await assertNoScheduleOverlap({
      classroomId: classroom._id,
      dayOfWeek: input.dayOfWeek,
      startMinutes: input.startMinutes,
      endMinutes: input.endMinutes,
    });
  }

  const schedule = await ClassroomSchedule.create({
    ...input,
    classroomId: classroom._id,
    cancelledAt: input.status === 'Cancelled' ? new Date() : null,
    cancelledBy: input.status === 'Cancelled' ? req.user._id : null,
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });

  return sendSuccess(
    res,
    {
      message: 'Classroom schedule added.',
      schedule,
    },
    201
  );
});

export const updateClassroomSchedule = asyncHandler(async (req, res) => {
  const { scheduleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
    throw new AppError('Invalid schedule ID.', 400);
  }

  const existing = await ClassroomSchedule.findById(scheduleId);
  if (!existing) {
    throw new AppError('Schedule entry not found.', 404);
  }

  const input = validateClassroomScheduleInput({
    courseCode: req.body.courseCode ?? existing.courseCode,
    courseName: req.body.courseName ?? existing.courseName,
    instructor: req.body.instructor ?? existing.instructor,
    dayOfWeek: req.body.dayOfWeek ?? existing.dayOfWeek,
    startTime: req.body.startTime ?? existing.startTime,
    endTime: req.body.endTime ?? existing.endTime,
    status: req.body.status ?? existing.status,
    cancellationReason: req.body.cancellationReason ?? existing.cancellationReason,
  });

  if (input.status === 'Scheduled') {
    await assertNoScheduleOverlap({
      classroomId: existing.classroomId,
      dayOfWeek: input.dayOfWeek,
      startMinutes: input.startMinutes,
      endMinutes: input.endMinutes,
      excludeScheduleId: existing._id,
    });
  }

  existing.courseCode = input.courseCode;
  existing.courseName = input.courseName;
  existing.instructor = input.instructor;
  existing.dayOfWeek = input.dayOfWeek;
  existing.startTime = input.startTime;
  existing.endTime = input.endTime;
  existing.startMinutes = input.startMinutes;
  existing.endMinutes = input.endMinutes;
  existing.status = input.status;
  existing.cancellationReason =
    input.status === 'Cancelled' ? input.cancellationReason : '';
  existing.cancelledAt =
    input.status === 'Cancelled' ? existing.cancelledAt || new Date() : null;
  existing.cancelledBy =
    input.status === 'Cancelled' ? existing.cancelledBy || req.user._id : null;
  existing.updatedBy = req.user._id;

  await existing.save();

  return sendSuccess(res, {
    message: 'Classroom schedule updated.',
    schedule: existing,
  });
});

export const cancelClassroomSchedule = asyncHandler(async (req, res) => {
  const { scheduleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
    throw new AppError('Invalid schedule ID.', 400);
  }

  const schedule = await ClassroomSchedule.findById(scheduleId);
  if (!schedule) {
    throw new AppError('Schedule entry not found.', 404);
  }

  const reason =
    typeof req.body?.cancellationReason === 'string'
      ? req.body.cancellationReason.trim().slice(0, 200)
      : '';

  schedule.status = 'Cancelled';
  schedule.cancellationReason = reason;
  schedule.cancelledAt = new Date();
  schedule.cancelledBy = req.user._id;
  schedule.updatedBy = req.user._id;

  await schedule.save();

  return sendSuccess(res, {
    message: 'Class session cancelled.',
    schedule,
  });
});

export const restoreClassroomSchedule = asyncHandler(async (req, res) => {
  const { scheduleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
    throw new AppError('Invalid schedule ID.', 400);
  }

  const schedule = await ClassroomSchedule.findById(scheduleId);
  if (!schedule) {
    throw new AppError('Schedule entry not found.', 404);
  }

  await assertNoScheduleOverlap({
    classroomId: schedule.classroomId,
    dayOfWeek: schedule.dayOfWeek,
    startMinutes: schedule.startMinutes,
    endMinutes: schedule.endMinutes,
    excludeScheduleId: schedule._id,
  });

  schedule.status = 'Scheduled';
  schedule.cancellationReason = '';
  schedule.cancelledAt = null;
  schedule.cancelledBy = null;
  schedule.updatedBy = req.user._id;

  await schedule.save();

  return sendSuccess(res, {
    message: 'Class session restored.',
    schedule,
  });
});

export const deleteClassroomSchedule = asyncHandler(async (req, res) => {
  const { scheduleId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(scheduleId)) {
    throw new AppError('Invalid schedule ID.', 400);
  }

  const deleted = await ClassroomSchedule.findByIdAndDelete(scheduleId);
  if (!deleted) {
    throw new AppError('Schedule entry not found.', 404);
  }

  return sendSuccess(res, {
    message: 'Schedule entry deleted.',
  });
});
