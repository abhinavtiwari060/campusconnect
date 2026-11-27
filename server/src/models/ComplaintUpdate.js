import mongoose from 'mongoose';
import { COMPLAINT_STATUSES } from '../constants/campusConstants.js';

const complaintUpdateSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
    oldStatus: {
      type: String,
      enum: [...COMPLAINT_STATUSES, 'New'],
      required: true,
    },
    newStatus: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

complaintUpdateSchema.index({ complaintId: 1, createdAt: 1 });

export const ComplaintUpdate = mongoose.model(
  'ComplaintUpdate',
  complaintUpdateSchema
);
