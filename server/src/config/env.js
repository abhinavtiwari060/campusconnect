import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(serverRoot, '.env') });

const parsePositiveNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const DEFAULT_ALLOWED_ORIGINS = [
  'https://campusconnect-phi-lime.vercel.app',
  'http://localhost:5173',
];

const envOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) =>
    origin
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/\/+$/, '')
  )
  .filter((origin) => origin && origin !== '*');

const allowedOrigins = Array.from(
  new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins])
);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePositiveNumber(process.env.PORT, 5000),
  clientOrigin: envOrigins[0] || DEFAULT_ALLOWED_ORIGINS[0],
  allowedOrigins,
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  geminiTimeoutMs: parsePositiveNumber(process.env.GEMINI_TIMEOUT_MS, 15000),
  geminiCooldownMs: parsePositiveNumber(process.env.GEMINI_COOLDOWN_MS, 60000),
  storageProvider: (process.env.STORAGE_PROVIDER || 'local').trim().toLowerCase(),
  uploadDir: path.resolve(serverRoot, process.env.UPLOAD_DIR || 'uploads'),
  maxFileSizeMb: parsePositiveNumber(process.env.MAX_FILE_SIZE_MB, 5),
};
