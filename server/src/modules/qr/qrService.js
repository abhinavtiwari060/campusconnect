import crypto from 'crypto';
import QRCode from 'qrcode';
import { env } from '../../config/env.js';
import { QR_CAMPUS_LOCATIONS } from '../../constants/campusLocations.js';
import { AppError } from '../../utils/AppError.js';

function getQrSigningSecret() {
  return env.jwtSecret || 'campusconnect-qr-dev-signing-key';
}

function signLocationCode(code) {
  return crypto
    .createHmac('sha256', getQrSigningSecret())
    .update(code)
    .digest('hex')
    .slice(0, 24);
}

export function createSignedLocationToken(code) {
  const sig = signLocationCode(code);
  return `${code}.${sig}`;
}

export function verifySignedLocationToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) {
    throw new AppError('Invalid QR location token format.', 400);
  }

  const parts = token.trim().split('.');
  if (parts.length !== 2) {
    throw new AppError('Invalid QR location token.', 400);
  }

  const [code, providedSig] = parts;
  const location = QR_CAMPUS_LOCATIONS.find((loc) => loc.code === code);
  if (!location) {
    throw new AppError('Unknown campus location identifier.', 404);
  }

  const expectedSig = signLocationCode(code);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    throw new AppError('QR location signature verification failed.', 400);
  }

  return {
    code: location.code,
    name: location.name,
    building: location.building,
    zone: location.zone,
    token,
  };
}

export async function listQrLocationsWithCodes(clientOrigin = env.clientOrigin) {
  const cleanOrigin = String(clientOrigin || 'http://localhost:5173').replace(/\/+$/, '');

  return Promise.all(
    QR_CAMPUS_LOCATIONS.map(async (loc) => {
      const token = createSignedLocationToken(loc.code);
      const reportUrl = `${cleanOrigin}/report?loc=${encodeURIComponent(token)}`;
      const qrDataUrl = await QRCode.toDataURL(reportUrl, {
        width: 260,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });

      return {
        ...loc,
        token,
        reportUrl,
        qrDataUrl,
      };
    })
  );
}
