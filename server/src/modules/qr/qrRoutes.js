import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/authMiddleware.js';
import { getQrLocations, resolveQrLocation } from './qrController.js';

const router = Router();

// Publicly resolvable only for valid HMAC-signed campus location tokens (exposes no user/complaint data)
router.get('/resolve', resolveQrLocation);

// Admin-only QR code generator listing
router.get('/locations', authenticate, authorize('admin'), getQrLocations);

export default router;
