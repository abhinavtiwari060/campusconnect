import mongoose from 'mongoose';

export const SCHEDULE_STATUSES = ['Scheduled', 'Cancelled'];

const classroomScheduleSchema = new mongoose.Schema(
  {
    classroomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Classroom',
      required: [true, 'Classroom reference is required'],
      index: true,
    },
    courseCode: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Course code cannot exceed 30 characters'],
      default: '',
    },
    courseName: {
      type: String,
      required: [true, 'Course or session name is required'],
      trim: true,
      maxlength: [120, 'Course name cannot exceed 120 characters'],
    },
    instructor: {
      type: String,
      trim: true,
      maxlength: [80, 'Instructor name cannot exceed 80 characters'],
      default: '',
    },
    dayOfWeek: {
      type: Number,
      required: [true, 'Day of week is required'],
      min: [0, 'Day of week must be between 0 (Sunday) and 6 (Saturday)'],
      max: [6, 'Day of week must be between 0 (Sunday) and 6 (Saturday)'],
      validate: {
        validator: Number.isInteger,
        message: 'Day of week must be an integer.',
      },
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Start time must be in HH:MM 24-hour format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [
        /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/,
        'End time must be in HH:MM 24-hour format',
      ],
    },
    startMinutes: {
      type: Number,
      required: true,
      min: 0,
      max: 1439,
    },
    endMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 1440,
    },
    status: {
      type: String,
      enum: SCHEDULE_STATUSES,
      default: 'Scheduled',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [200, 'Cancellation reason cannot exceed 200 characters'],
      default: '',
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

classroomScheduleSchema.index({ classroomId: 1, dayOfWeek: 1, startMinutes: 1 });

export const ClassroomSchedule = mongoose.model(
  'ClassroomSchedule',
  classroomScheduleSchema
);
