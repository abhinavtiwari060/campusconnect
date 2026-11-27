import crypto from 'crypto';
import mongoose from 'mongoose';
import { Complaint } from '../models/Complaint.js';
import { ComplaintUpdate } from '../models/ComplaintUpdate.js';
import { analyzeComplaintWithAi } from '../services/ai/geminiService.js';
import { storageService } from '../services/storage/storageService.js';
import { verifySignedLocationToken } from '../modules/qr/qrService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  validateComplaintInput,
  validateComplaintStatusInput,
} from '../utils/validators.js';

function generateComplaintCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CC-${year}-${suffix}`;
}

function buildComplaintFilter({ status, priority, category, department, search }) {
  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (department) filter.assignedDepartment = department;
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { complaintId: regex },
      { title: regex },
      { location: regex },
      { assignedDepartment: regex },
    ];
  }
  return filter;
}

async function findComplaintByIdentifier(identifier) {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    const byId = await Complaint.findById(identifier).populate(
      'userId',
      'name email department role'
    );
    if (byId) return byId;
  }

  return Complaint.findOne({ complaintId: identifier }).populate(
    'userId',
    'name email department role'
  );
}

export const createComplaint = asyncHandler(async (req, res) => {
  const input = validateComplaintInput(req.body);

  let resolvedLocation = input.location;
  if (input.qrToken) {
    const verifiedQrLocation = verifySignedLocationToken(input.qrToken);
    resolvedLocation = verifiedQrLocation.name;
  }

  let imageUrl = '';
  if (req.file) {
    const saved = await storageService.saveFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      subfolder: 'complaints',
    });
    imageUrl = saved.url;
  }

  const aiResult =
    input.aiAnalysis && input.aiAnalysis.summary
      ? {
          source: input.aiAnalysis.source === 'gemini' ? 'gemini' : 'rule-based',
          analysisLabel:
            input.aiAnalysis.source === 'gemini'
              ? 'Gemini AI'
              : 'Rule-Based Analysis',
          model: String(input.aiAnalysis.model || ''),
          title: String(input.aiAnalysis.title || input.title).slice(0, 160),
          summary: String(input.aiAnalysis.summary || '').slice(0, 500),
          category: String(input.aiAnalysis.category || input.category),
          priority: String(input.aiAnalysis.priority || input.priority || 'Medium'),
          department: String(
            input.aiAnalysis.department ||
              input.assignedDepartment ||
              'General Administration'
          ),
          recommendedAction: String(input.aiAnalysis.recommendedAction || '').slice(0, 300),
          confidence: Number.isFinite(Number(input.aiAnalysis.confidence))
            ? Math.min(1, Math.max(0, Number(input.aiAnalysis.confidence)))
            : 0.6,
          reason: String(input.aiAnalysis.reason || '').slice(0, 500),
          fallbackUsed: Boolean(input.aiAnalysis.fallbackUsed),
          errorType: input.aiAnalysis.errorType || null,
          quotaExhausted: Boolean(input.aiAnalysis.quotaExhausted),
          notice: String(input.aiAnalysis.notice || ''),
        }
      : await analyzeComplaintWithAi({
          title: input.title,
          description: input.description,
          category: input.category,
          location: resolvedLocation,
          imageFile: req.file || null,
        });

  const resolvedDepartment =
    input.assignedDepartment || aiResult.department || 'General Administration';

  const complaint = await Complaint.create({
    complaintId: generateComplaintCode(),
    title: input.title,
    description: input.description,
    imageUrl,
    category: input.category || aiResult.category,
    priority: input.priority || aiResult.priority,
    suggestedDepartment: aiResult.department,
    assignedDepartment: resolvedDepartment,
    status: 'Pending',
    location: resolvedLocation,
    userId: req.user._id,
    aiAnalysis: {
      source: aiResult.source,
      analysisLabel: aiResult.analysisLabel,
      model: aiResult.model,
      title: aiResult.title,
      summary: aiResult.summary,
      category: aiResult.category,
      priority: aiResult.priority,
      department: aiResult.department,
      recommendedAction: aiResult.recommendedAction,
      confidence: aiResult.confidence,
      reason: aiResult.reason,
      fallbackUsed: aiResult.fallbackUsed,
      errorType: aiResult.errorType,
      quotaExhausted: aiResult.quotaExhausted,
      notice: aiResult.notice,
      analyzedAt: new Date(),
    },
  });

  await ComplaintUpdate.create({
    complaintId: complaint._id,
    oldStatus: 'New',
    newStatus: 'Pending',
    comment: `Complaint logged. ${aiResult.summary}`,
    updatedBy: req.user._id,
  });

  return sendSuccess(
    res,
    {
      message: 'Complaint submitted successfully.',
      complaint,
    },
    201
  );
});

export const getMyComplaints = asyncHandler(async (req, res) => {
  const filter = {
    ...buildComplaintFilter(req.query),
    userId: req.user._id,
  };

  const complaints = await Complaint.find(filter).sort({ createdAt: -1 });
  return sendSuccess(res, { complaints });
});

export const getAllComplaints = asyncHandler(async (req, res) => {
  const filter = buildComplaintFilter(req.query);

  const allowedSortFields = new Set([
    'createdAt',
    'updatedAt',
    'priority',
    'status',
    'complaintId',
  ]);
  const sortField = allowedSortFields.has(req.query.sortBy)
    ? req.query.sortBy
    : 'createdAt';
  const sortDirection = req.query.sortOrder === 'asc' ? 1 : -1;

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [complaints, totalItems] = await Promise.all([
    Complaint.find(filter)
      .populate('userId', 'name email department')
      .sort({ [sortField]: sortDirection })
      .skip(skip)
      .limit(limit),
    Complaint.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    complaints,
    pagination: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  });
});

export const getComplaintDetails = asyncHandler(async (req, res) => {
  const complaint = await findComplaintByIdentifier(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  const ownerId = complaint.userId?._id || complaint.userId;
  if (req.user.role !== 'admin' && !ownerId.equals(req.user._id)) {
    throw new AppError('You do not have permission to view this complaint.', 403);
  }

  const updates = await ComplaintUpdate.find({ complaintId: complaint._id })
    .populate('updatedBy', 'name role')
    .sort({ createdAt: 1 });

  return sendSuccess(res, {
    complaint,
    updates,
  });
});

export const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status, priority, assignedDepartment, comment } =
    validateComplaintStatusInput(req.body);

  const complaint = await findComplaintByIdentifier(req.params.id);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }

  const oldStatus = complaint.status;
  complaint.status = status;
  if (priority) complaint.priority = priority;
  if (assignedDepartment) complaint.assignedDepartment = assignedDepartment;
  await complaint.save();

  const updateRecord = await ComplaintUpdate.create({
    complaintId: complaint._id,
    oldStatus,
    newStatus: status,
    comment:
      comment ||
      `Status updated from ${oldStatus} to ${status}${
        assignedDepartment ? ` (${assignedDepartment})` : ''
      }.`,
    updatedBy: req.user._id,
  });

  await updateRecord.populate('updatedBy', 'name role');

  return sendSuccess(res, {
    message: 'Complaint status updated successfully.',
    complaint,
    update: updateRecord,
  });
});
