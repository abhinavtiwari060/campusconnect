import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects to MongoDB Atlas when MONGODB_URI is configured.
 * Leaves the server running in degraded mode if unconfigured so health checks remain informative.
 */
export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.warn('[db] MONGODB_URI is not set. Running without a database connection.');
    return { connected: false, reason: 'not_configured' };
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log('[db] Connected to MongoDB Atlas.');
    return { connected: true };
  } catch (error) {
    console.error('[db] MongoDB connection failed:', error.message);
    return { connected: false, reason: error.message };
  }
}

export function getDatabaseStatus() {
  const configured = Boolean(env.mongodbUri);
  const readyState = mongoose.connection.readyState;

  return {
    configured,
    state: configured ? READY_STATE_LABELS[readyState] || 'unknown' : 'not_configured',
  };
}
