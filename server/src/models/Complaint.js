import mongoose from 'mongoose';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../constants/campusConstants.js';

const aiAnalysisSubSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ['gemini', 'rule-based'],
      default: 'rule-based',
    },
    analysisLabel: {
      type: String,
      default: 'Rule-Based Analysis',
    },
    model: { type: String, default: '' },
    title: { type: String, default: '' },
    summary: { type: String, default: '' },
    category: { type: String, default: '' },
    priority: { type: String, default: '' },
    department: { type: String, default: '' },
    recommendedAction: { type: String, default: '' },
    confidence: { type: Number, min: 0, max: 1, default: 0.6 },
    reason: { type: String, default: '' },
    fallbackUsed: { type: Boolean, default: false },
    errorType: { type: String, default: null },
    quotaExhausted: { type: Boolean, default: false },
    notice: { type: String, default: '' },
    analyzedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
      required: true,
    },
    suggestedDepartment: {
      type: String,
      trim: true,
      default: 'General Administration',
    },
    assignedDepartment: {
      type: String,
      trim: true,
      default: 'General Administration',
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Pending',
      required: true,
    },
    location: {
      type: String,
      required: [true, 'Campus location is required'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    aiAnalysis: {
      type: aiAnalysisSubSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

complaintSchema.index({ userId: 1, createdAt: -1 });
complaintSchema.index({ status: 1, priority: 1, createdAt: -1 });
complaintSchema.index({ category: 1, createdAt: -1 });
complaintSchema.index({ assignedDepartment: 1, status: 1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
