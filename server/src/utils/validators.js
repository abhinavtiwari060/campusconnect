import {
  CAMPUS_DEPARTMENTS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_TYPES,
} from '../constants/campusConstants.js';
import { ALL_CAMPUS_LOCATION_NAMES } from '../constants/campusLocations.js';
import { CLASSROOM_TYPES } from '../models/Classroom.js';
import { SCHEDULE_STATUSES } from '../models/ClassroomSchedule.js';
import { parseTimeToMinutes } from '../services/classroomAvailabilityService.js';
import { AppError } from './AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireString(value, fieldLabel, minLen = 1, maxLen = 500) {
  if (typeof value !== 'string') {
    return `${fieldLabel} must be a string.`;
  }
  const trimmed = value.trim();
  if (trimmed.length < minLen) {
    return `${fieldLabel} must be at least ${minLen} characters.`;
  }
  if (trimmed.length > maxLen) {
    return `${fieldLabel} cannot exceed ${maxLen} characters.`;
  }
  return null;
}

function assertValid(errors) {
  if (Object.keys(errors).length > 0) {
    throw new AppError('Validation failed.', 400, errors);
  }
}

export function validateRegisterInput(body = {}) {
  if (body.role && body.role !== 'student') {
    throw new AppError('Public administrator registration is not permitted.', 403);
  }

  const errors = {};
  const nameErr = requireString(body.name, 'Full name', 2, 80);
  if (nameErr) errors.name = nameErr;

  if (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.email = 'Provide a valid email address.';
  }

  const passErr = requireString(body.password, 'Password', 8, 128);
  if (passErr) errors.password = passErr;

  if (body.department !== undefined && typeof body.department !== 'string') {
    errors.department = 'Department must be a string.';
  }

  assertValid(errors);

  return {
    name: body.name.trim(),
    email: body.email.trim().toLowerCase(),
    password: body.password,
    department: typeof body.department === 'string' ? body.department.trim() : '',
  };
}

export function validateLoginInput(body = {}) {
  const errors = {};
  if (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
    errors.email = 'Provide a valid email address.';
  }
  if (typeof body.password !== 'string' || body.password.length === 0) {
    errors.password = 'Password is required.';
  }
  assertValid(errors);

  return {
    email: body.email.trim().toLowerCase(),
    password: body.password,
  };
}

export function validateComplaintInput(body = {}) {
  const errors = {};
  const titleErr = requireString(body.title, 'Title', 3, 160);
  if (titleErr) errors.title = titleErr;

  const descErr = requireString(body.description, 'Description', 10, 2000);
  if (descErr) errors.description = descErr;

  const locErr = requireString(body.location, 'Location', 2, 160);
  if (locErr) {
    errors.location = locErr;
  } else if (
    !body.qrToken &&
    !ALL_CAMPUS_LOCATION_NAMES.some((loc) => body.location.trim().startsWith(loc))
  ) {
    errors.location = 'Select a valid campus location.';
  }

  if (!COMPLAINT_CATEGORIES.includes(body.category)) {
    errors.category = `Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}.`;
  }

  if (
    body.priority !== undefined &&
    body.priority !== '' &&
    !COMPLAINT_PRIORITIES.includes(body.priority)
  ) {
    errors.priority = `Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}.`;
  }

  if (
    body.assignedDepartment !== undefined &&
    body.assignedDepartment !== '' &&
    !CAMPUS_DEPARTMENTS.includes(body.assignedDepartment)
  ) {
    errors.assignedDepartment = `Department must be one of: ${CAMPUS_DEPARTMENTS.join(', ')}.`;
  }

  assertValid(errors);

  let parsedAiAnalysis = null;
  if (body.aiAnalysis) {
    try {
      const raw =
        typeof body.aiAnalysis === 'string'
          ? JSON.parse(body.aiAnalysis)
          : body.aiAnalysis;
      if (raw && typeof raw === 'object') {
        parsedAiAnalysis = raw;
      }
    } catch {
      parsedAiAnalysis = null;
    }
  }

  return {
    title: body.title.trim(),
    description: body.description.trim(),
    location: body.location.trim(),
    qrToken: typeof body.qrToken === 'string' ? body.qrToken.trim() : '',
    category: body.category,
    priority: body.priority || undefined,
    assignedDepartment: body.assignedDepartment || body.department || undefined,
    aiAnalysis: parsedAiAnalysis,
  };
}

export function validateComplaintStatusInput(body = {}) {
  const errors = {};
  if (!COMPLAINT_STATUSES.includes(body.status)) {
    errors.status = `Status must be one of: ${COMPLAINT_STATUSES.join(', ')}.`;
  }
  if (
    body.priority !== undefined &&
    body.priority !== '' &&
    !COMPLAINT_PRIORITIES.includes(body.priority)
  ) {
    errors.priority = `Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}.`;
  }
  if (body.comment !== undefined && typeof body.comment !== 'string') {
    errors.comment = 'Comment must be a string.';
  } else if (typeof body.comment === 'string' && body.comment.trim().length > 1000) {
    errors.comment = 'Comment cannot exceed 1000 characters.';
  }
  if (
    body.assignedDepartment !== undefined &&
    typeof body.assignedDepartment !== 'string'
  ) {
    errors.assignedDepartment = 'Assigned department must be a string.';
  }

  assertValid(errors);

  return {
    status: body.status,
    priority: body.priority || undefined,
    assignedDepartment:
      typeof body.assignedDepartment === 'string'
        ? body.assignedDepartment.trim()
        : undefined,
    comment: typeof body.comment === 'string' ? body.comment.trim() : '',
  };
}

export function validateAiAnalyzeInput(body = {}) {
  const errors = {};

  if (body.title !== undefined && typeof body.title !== 'string') {
    errors.title = 'Title must be a string.';
  } else if (typeof body.title === 'string' && body.title.trim().length > 160) {
    errors.title = 'Title cannot exceed 160 characters.';
  }

  const descErr = requireString(body.description, 'Description', 10, 2000);
  if (descErr) errors.description = descErr;

  assertValid(errors);

  return {
    title: typeof body.title === 'string' ? body.title.trim() : '',
    description: body.description.trim(),
    category: typeof body.category === 'string' ? body.category.trim() : '',
    location: typeof body.location === 'string' ? body.location.trim() : '',
  };
}

export function validateAiChatInput(body = {}) {
  const errors = {};
  const msgErr = requireString(body.message, 'Message', 2, 500);
  if (msgErr) errors.message = msgErr;

  if (body.history !== undefined && !Array.isArray(body.history)) {
    errors.history = 'History must be an array of messages.';
  }

  assertValid(errors);

  const safeHistory = Array.isArray(body.history)
    ? body.history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string'
        )
        .slice(-8)
        .map((item) => ({
          role: item.role,
          content: item.content.trim().slice(0, 800),
        }))
    : [];

  return {
    message: body.message.trim(),
    history: safeHistory,
  };
}

export function validateLostFoundInput(body = {}) {
  const errors = {};
  const nameErr = requireString(body.itemName, 'Item name', 2, 140);
  if (nameErr) errors.itemName = nameErr;

  const descErr = requireString(body.description, 'Description', 10, 1000);
  if (descErr) errors.description = descErr;

  if (!LOST_FOUND_TYPES.includes(body.itemType)) {
    errors.itemType = `Item type must be one of: ${LOST_FOUND_TYPES.join(', ')}.`;
  }

  const locErr = requireString(body.location, 'Location', 2, 160);
  if (locErr) errors.location = locErr;

  if (
    body.category !== undefined &&
    body.category !== '' &&
    !LOST_FOUND_CATEGORIES.includes(body.category)
  ) {
    errors.category = `Category must be one of: ${LOST_FOUND_CATEGORIES.join(', ')}.`;
  }

  assertValid(errors);

  return {
    itemName: body.itemName.trim(),
    description: body.description.trim(),
    itemType: body.itemType,
    location: body.location.trim(),
    category: body.category || 'Other',
  };
}

export function validateLostFoundConnectInput(body = {}) {
  const errors = {};
  const noteErr = requireString(body.note, 'Verification note', 5, 300);
  if (noteErr) errors.note = noteErr;
  assertValid(errors);
  return { note: body.note.trim() };
}

export function validateLostFoundFlagInput(body = {}) {
  const errors = {};
  const reasonErr = requireString(body.reason, 'Moderation reason', 5, 200);
  if (reasonErr) errors.reason = reasonErr;
  assertValid(errors);
  return { reason: body.reason.trim() };
}

export function validateCampusInfoInput(body = {}) {
  const errors = {};
  const titleErr = requireString(body.title, 'Title', 3, 140);
  if (titleErr) errors.title = titleErr;

  const catErr = requireString(body.category, 'Category', 2, 80);
  if (catErr) errors.category = catErr;

  const descErr = requireString(body.description, 'Description', 5, 1000);
  if (descErr) errors.description = descErr;

  const locErr = requireString(body.location, 'Location', 2, 160);
  if (locErr) {
    errors.location = locErr;
  } else if (
    !body.qrToken &&
    !ALL_CAMPUS_LOCATION_NAMES.some((loc) => body.location.trim().startsWith(loc))
  ) {
    errors.location = 'Select a valid campus location.';
  }

  const timeErr = requireString(body.timings, 'Timings', 2, 160);
  if (timeErr) errors.timings = timeErr;

  const contactErr = requireString(
    body.contactInformation,
    'Contact information',
    3,
    200
  );
  if (contactErr) errors.contactInformation = contactErr;

  assertValid(errors);

  return {
    title: body.title.trim(),
    category: body.category.trim(),
    description: body.description.trim(),
    location: body.location.trim(),
    timings: body.timings.trim(),
    contactInformation: body.contactInformation.trim(),
  };
}

export function validateClassroomInput(body = {}) {
  const errors = {};
  const codeErr = requireString(body.roomCode, 'Room code', 2, 30);
  if (codeErr) errors.roomCode = codeErr;

  const nameErr = requireString(body.name, 'Classroom name', 2, 100);
  if (nameErr) errors.name = nameErr;

  const bldgErr = requireString(body.building, 'Building', 2, 100);
  if (bldgErr) errors.building = bldgErr;

  const floorNum = Number(body.floor);
  if (
    body.floor === undefined ||
    body.floor === '' ||
    body.floor === null ||
    !Number.isInteger(floorNum) ||
    floorNum < -2 ||
    floorNum > 50
  ) {
    errors.floor = 'Floor must be an integer between -2 and 50.';
  }

  let capacity = null;
  if (body.capacity !== undefined && body.capacity !== '' && body.capacity !== null) {
    const capNum = Number(body.capacity);
    if (!Number.isInteger(capNum) || capNum < 1 || capNum > 2000) {
      errors.capacity = 'Capacity must be an integer between 1 and 2000.';
    } else {
      capacity = capNum;
    }
  }

  const roomType = body.roomType || 'Classroom';
  if (!CLASSROOM_TYPES.includes(roomType)) {
    errors.roomType = `Room type must be one of: ${CLASSROOM_TYPES.join(', ')}.`;
  }

  assertValid(errors);

  return {
    roomCode: body.roomCode.trim().toUpperCase(),
    name: body.name.trim(),
    building: body.building.trim(),
    floor: floorNum,
    capacity,
    roomType,
  };
}

export function validateClassroomScheduleInput(body = {}) {
  const errors = {};

  if (body.courseCode !== undefined && typeof body.courseCode !== 'string') {
    errors.courseCode = 'Course code must be a string.';
  } else if (typeof body.courseCode === 'string' && body.courseCode.trim().length > 30) {
    errors.courseCode = 'Course code cannot exceed 30 characters.';
  }

  const courseNameErr = requireString(body.courseName, 'Course or session name', 2, 120);
  if (courseNameErr) errors.courseName = courseNameErr;

  if (body.instructor !== undefined && typeof body.instructor !== 'string') {
    errors.instructor = 'Instructor must be a string.';
  } else if (typeof body.instructor === 'string' && body.instructor.trim().length > 80) {
    errors.instructor = 'Instructor name cannot exceed 80 characters.';
  }

  const dayNum = Number(body.dayOfWeek);
  if (
    body.dayOfWeek === undefined ||
    body.dayOfWeek === '' ||
    body.dayOfWeek === null ||
    !Number.isInteger(dayNum) ||
    dayNum < 0 ||
    dayNum > 6
  ) {
    errors.dayOfWeek = 'Day of week must be an integer from 0 (Sunday) to 6 (Saturday).';
  }

  const startMinutes = parseTimeToMinutes(body.startTime);
  if (startMinutes === null) {
    errors.startTime = 'Start time must be in 24-hour HH:MM format.';
  }

  const endMinutes = parseTimeToMinutes(body.endTime, { allow24: true });
  if (endMinutes === null) {
    errors.endTime = 'End time must be in 24-hour HH:MM format.';
  }

  if (startMinutes !== null && endMinutes !== null && endMinutes <= startMinutes) {
    errors.endTime = 'End time must be strictly after start time.';
  }

  const status = body.status || 'Scheduled';
  if (!SCHEDULE_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${SCHEDULE_STATUSES.join(', ')}.`;
  }

  if (
    body.cancellationReason !== undefined &&
    typeof body.cancellationReason !== 'string'
  ) {
    errors.cancellationReason = 'Cancellation reason must be a string.';
  } else if (
    typeof body.cancellationReason === 'string' &&
    body.cancellationReason.trim().length > 200
  ) {
    errors.cancellationReason = 'Cancellation reason cannot exceed 200 characters.';
  }

  assertValid(errors);

  return {
    courseCode: typeof body.courseCode === 'string' ? body.courseCode.trim().toUpperCase() : '',
    courseName: body.courseName.trim(),
    instructor: typeof body.instructor === 'string' ? body.instructor.trim() : '',
    dayOfWeek: dayNum,
    startTime: body.startTime.trim(),
    endTime: body.endTime.trim(),
    startMinutes,
    endMinutes,
    status,
    cancellationReason:
      typeof body.cancellationReason === 'string'
        ? body.cancellationReason.trim()
        : '',
  };
}
