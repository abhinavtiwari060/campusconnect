import mongoose from 'mongoose';
import { CampusInfo } from '../models/CampusInfo.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validateCampusInfoInput } from '../utils/validators.js';

export const getCampusInfo = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const filter = {};

  if (category) filter.category = category;
  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { title: regex },
      { category: regex },
      { description: regex },
      { location: regex },
    ];
  }

  const items = await CampusInfo.find(filter).sort({ category: 1, title: 1 });
  return sendSuccess(res, { items });
});

export const createCampusInfo = asyncHandler(async (req, res) => {
  const input = validateCampusInfoInput(req.body);
  const item = await CampusInfo.create({
    ...input,
    isSample: Boolean(req.body.isSample),
  });

  return sendSuccess(
    res,
    {
      message: 'Campus information entry added.',
      item,
    },
    201
  );
});

export const updateCampusInfo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid campus information ID.', 400);
  }

  const input = validateCampusInfoInput(req.body);
  const item = await CampusInfo.findByIdAndUpdate(
    id,
    {
      ...input,
      isSample: false,
    },
    { new: true, runValidators: true }
  );

  if (!item) {
    throw new AppError('Campus information entry not found.', 404);
  }

  return sendSuccess(res, {
    message: 'Campus information entry updated.',
    item,
  });
});

export const deleteCampusInfo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid campus information ID.', 400);
  }

  const deleted = await CampusInfo.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Campus information entry not found.', 404);
  }

  return sendSuccess(res, {
    message: 'Campus information entry deleted.',
  });
});
