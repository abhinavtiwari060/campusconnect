import { asyncHandler } from '../../utils/AppError.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import {
  listQrLocationsWithCodes,
  verifySignedLocationToken,
} from './qrService.js';

export const getQrLocations = asyncHandler(async (_req, res) => {
  const locations = await listQrLocationsWithCodes();
  return sendSuccess(res, { locations });
});

export const resolveQrLocation = asyncHandler(async (req, res) => {
  const location = verifySignedLocationToken(req.query.token);
  return sendSuccess(res, { location });
});
