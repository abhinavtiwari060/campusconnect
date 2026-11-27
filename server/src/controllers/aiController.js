import mongoose from 'mongoose';
import { CampusInfo } from '../models/CampusInfo.js';
import {
  analyzeComplaintWithAi,
  chatWithCampusAssistant,
} from '../services/ai/geminiService.js';
import { asyncHandler } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  validateAiAnalyzeInput,
  validateAiChatInput,
} from '../utils/validators.js';

export const analyzeComplaint = asyncHandler(async (req, res) => {
  const input = validateAiAnalyzeInput(req.body);

  const analysis = await analyzeComplaintWithAi({
    ...input,
    imageFile: req.file || null,
  });

  return sendSuccess(res, { analysis });
});

export const chatAssistant = asyncHandler(async (req, res) => {
  const { message, history } = validateAiChatInput(req.body);

  let campusInfoList = [];
  if (mongoose.connection.readyState === 1) {
    campusInfoList = await CampusInfo.find({}).limit(50).lean();
  }

  const result = await chatWithCampusAssistant({
    message,
    history,
    campusInfoList,
  });

  return sendSuccess(res, result);
});
