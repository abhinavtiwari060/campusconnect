import mongoose from 'mongoose';

export const CLASSROOM_TYPES = [
  'Classroom',
  'Lecture Hall',
  'Seminar Room',
  'Computer Lab',
  'Tutorial Room',
];

const classroomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: [true, 'Room code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Room code cannot exceed 30 characters'],
    },
    name: {
      type: String,
      required: [true, 'Classroom name is required'],
      trim: true,
      maxlength: [100, 'Classroom name cannot exceed 100 characters'],
    },
    building: {
      type: String,
      required: [true, 'Building is required'],
      trim: true,
      maxlength: [100, 'Building cannot exceed 100 characters'],
    },
    floor: {
      type: Number,
      required: [true, 'Floor is required'],
      min: [-2, 'Floor cannot be below -2'],
      max: [50, 'Floor cannot exceed 50'],
      validate: {
        validator: Number.isInteger,
        message: 'Floor must be an integer.',
      },
    },
    capacity: {
      type: Number,
      default: null,
      min: [1, 'Capacity must be at least 1'],
      max: [2000, 'Capacity cannot exceed 2000'],
    },
    roomType: {
      type: String,
      enum: CLASSROOM_TYPES,
      default: 'Classroom',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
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

classroomSchema.index({ building: 1, floor: 1, roomCode: 1 });

export const Classroom = mongoose.model('Classroom', classroomSchema);
