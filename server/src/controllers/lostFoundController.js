import mongoose from 'mongoose';
import { LOST_FOUND_STATUSES } from '../constants/campusConstants.js';
import { LostFound } from '../models/LostFound.js';
import { findSmartLostFoundMatches } from '../modules/lostFound/lostFoundMatcher.js';
import { storageService } from '../services/storage/storageService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  validateLostFoundConnectInput,
  validateLostFoundFlagInput,
  validateLostFoundInput,
} from '../utils/validators.js';

function maskReporterDisplayName(name = 'Campus Member') {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || 'Campus Member';
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

/**
 * Strips private contact info (email, reporter IDs, other users' request notes)
 * from public listings. Only the item owner and admins can inspect connection requests.
 */
function sanitizeLostFoundItem(item, currentUser) {
  const obj = typeof item.toObject === 'function' ? item.toObject() : { ...item };
  const ownerId = obj.reportedBy?._id || obj.reportedBy;
  const isOwner = Boolean(currentUser && ownerId && String(ownerId) === String(currentUser._id));
  const isAdmin = currentUser?.role === 'admin';

  const requests = Array.isArray(obj.connectRequests) ? obj.connectRequests : [];
  const flags = Array.isArray(obj.flags) ? obj.flags : [];

  return {
    _id: obj._id,
    itemName: obj.itemName,
    description: obj.description,
    category: obj.category || 'Other',
    imageUrl: obj.imageUrl || '',
    itemType: obj.itemType,
    location: obj.location,
    status: obj.status,
    moderationStatus: obj.moderationStatus || 'Active',
    removedReason: isAdmin ? obj.removedReason || '' : '',
    reporterDisplayName: maskReporterDisplayName(obj.reportedBy?.name),
    isOwner,
    requestCount: requests.length,
    hasRequested: Boolean(
      currentUser &&
        requests.some((r) => String(r.requesterId) === String(currentUser._id))
    ),
    connectRequests: isOwner || isAdmin ? requests : undefined,
    flagCount: isAdmin ? flags.length : undefined,
    flags: isAdmin ? flags : undefined,
    createdAt: obj.createdAt,
  };
}

export const getLostFoundItems = asyncHandler(async (req, res) => {
  const { itemType, status, category, search, includeRemoved } = req.query;
  const filter = {};

  if (req.user.role !== 'admin' || includeRemoved !== 'true') {
    filter.moderationStatus = { $ne: 'Removed' };
  }

  if (itemType) filter.itemType = itemType;
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { itemName: regex },
      { description: regex },
      { location: regex },
      { category: regex },
    ];
  }

  const items = await LostFound.find(filter)
    .populate('reportedBy', 'name')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    items: items.map((item) => sanitizeLostFoundItem(item, req.user)),
  });
});

export const createLostFoundItem = asyncHandler(async (req, res) => {
  const input = validateLostFoundInput(req.body);

  let imageUrl = '';
  if (req.file) {
    const saved = await storageService.saveFile({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      subfolder: 'lost-found',
    });
    imageUrl = saved.url;
  }

  const item = await LostFound.create({
    ...input,
    imageUrl,
    reportedBy: req.user._id,
    status: 'Open',
    moderationStatus: 'Active',
  });

  await item.populate('reportedBy', 'name');

  return sendSuccess(
    res,
    {
      message: 'Lost & Found item reported successfully.',
      item: sanitizeLostFoundItem(item, req.user),
    },
    201
  );
});

export const requestLostFoundConnect = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Lost & Found item ID.', 400);
  }

  const { note } = validateLostFoundConnectInput(req.body);

  const item = await LostFound.findById(id).populate('reportedBy', 'name');
  if (!item || item.moderationStatus === 'Removed') {
    throw new AppError('Listing not found.', 404);
  }

  const ownerId = item.reportedBy?._id || item.reportedBy;
  if (String(ownerId) === String(req.user._id)) {
    throw new AppError('You cannot send a connection request on your own listing.', 400);
  }

  item.connectRequests.push({
    requesterId: req.user._id,
    requesterName: maskReporterDisplayName(req.user.name),
    note,
  });
  await item.save();

  return sendSuccess(res, {
    message:
      'Connection request sent privately to the reporter without exposing personal contact details.',
    item: sanitizeLostFoundItem(item, req.user),
  });
});

export const flagLostFoundItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Lost & Found item ID.', 400);
  }

  const { reason } = validateLostFoundFlagInput(req.body);
  const item = await LostFound.findById(id);
  if (!item || item.moderationStatus === 'Removed') {
    throw new AppError('Listing not found.', 404);
  }

  const alreadyFlagged = item.flags.some(
    (f) => String(f.userId) === String(req.user._id)
  );
  if (!alreadyFlagged) {
    item.flags.push({ userId: req.user._id, reason });
    await item.save();
  }

  return sendSuccess(res, {
    message: 'Listing flagged for administrator review.',
  });
});

export const updateLostFoundStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Lost & Found item ID.', 400);
  }
  if (!LOST_FOUND_STATUSES.includes(status)) {
    throw new AppError(
      `Status must be one of: ${LOST_FOUND_STATUSES.join(', ')}.`,
      400
    );
  }

  const item = await LostFound.findById(id).populate('reportedBy', 'name');
  if (!item || item.moderationStatus === 'Removed') {
    throw new AppError('Listing not found.', 404);
  }

  const ownerId = item.reportedBy?._id || item.reportedBy;
  if (req.user.role !== 'admin' && String(ownerId) !== String(req.user._id)) {
    throw new AppError('Only the reporter or an administrator can update status.', 403);
  }

  item.status = status;
  await item.save();

  return sendSuccess(res, {
    message: 'Listing status updated.',
    item: sanitizeLostFoundItem(item, req.user),
  });
});

export const getLostFoundMatches = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Lost & Found item ID.', 400);
  }

  const targetItem = await LostFound.findById(id);
  if (!targetItem || targetItem.moderationStatus === 'Removed') {
    throw new AppError('Listing not found.', 404);
  }

  const oppositeType = targetItem.itemType === 'Lost' ? 'Found' : 'Lost';
  const candidates = await LostFound.find({
    itemType: oppositeType,
    status: 'Open',
    moderationStatus: { $ne: 'Removed' },
    _id: { $ne: targetItem._id },
  })
    .sort({ createdAt: -1 })
    .limit(20);

  const matchResult = await findSmartLostFoundMatches({
    targetItem,
    candidateItems: candidates,
  });

  return sendSuccess(res, matchResult);
});

export const removeLostFoundItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid Lost & Found item ID.', 400);
  }

  const reason =
    typeof req.body?.reason === 'string' && req.body.reason.trim()
      ? req.body.reason.trim().slice(0, 200)
      : 'Removed by administrator moderation.';

  const item = await LostFound.findByIdAndUpdate(
    id,
    {
      moderationStatus: 'Removed',
      removedReason: reason,
    },
    { new: true }
  ).populate('reportedBy', 'name');

  if (!item) {
    throw new AppError('Listing not found.', 404);
  }

  return sendSuccess(res, {
    message: 'Listing removed by administrator moderation.',
    item: sanitizeLostFoundItem(item, req.user),
  });
});
