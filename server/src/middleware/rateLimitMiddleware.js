import { AppError } from '../utils/AppError.js';

/**
 * In-memory sliding-window rate limiter keyed by authenticated user ID or IP.
 * Protects free-tier Gemini AI quotas from rapid bursts.
 */
export function createRateLimiter({
  windowMs = 60_000,
  maxRequests = 20,
  message = 'Too many requests. Please wait a moment and try again.',
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip || 'anonymous';
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (hits.get(key) || []).filter((ts) => ts > windowStart);

    res.setHeader('X-RateLimit-Limit', String(maxRequests));

    if (timestamps.length >= maxRequests) {
      const oldest = timestamps[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(new AppError(message, 429));
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    res.setHeader('X-RateLimit-Remaining', String(maxRequests - timestamps.length));

    return next();
  };
}
