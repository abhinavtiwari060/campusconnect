import mongoose from 'mongoose';
import {
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_MODERATION,
  LOST_FOUND_STATUSES,
  LOST_FOUND_TYPES,
} from '../constants/campusConstants.js';

const connectRequestSchema = new mongoose.Schema(
  {
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requesterName: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const flagSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const lostFoundSchema = new mongoose.Schema(
  {
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      minlength: [2, 'Item name must be at least 2 characters'],
      maxlength: [140, 'Item name cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: LOST_FOUND_CATEGORIES,
      default: 'Other',
      required: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    itemType: {
      type: String,
      enum: LOST_FOUND_TYPES,
      required: [true, 'Item type (Lost or Found) is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: LOST_FOUND_STATUSES,
      default: 'Open',
      required: true,
    },
    moderationStatus: {
      type: String,
      enum: LOST_FOUND_MODERATION,
      default: 'Active',
      required: true,
    },
    removedReason: {
      type: String,
      trim: true,
      default: '',
    },
    connectRequests: {
      type: [connectRequestSchema],
      default: [],
    },
    flags: {
      type: [flagSchema],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    versionKey: false,
  }
);

lostFoundSchema.index({ itemType: 1, status: 1, moderationStatus: 1, createdAt: -1 });
lostFoundSchema.index({ reportedBy: 1, createdAt: -1 });

export const LostFound = mongoose.model('LostFound', lostFoundSchema);
