import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';

export function getHealthStatus(_req, res) {
  const database = getDatabaseStatus();

  res.status(200).json({
    success: true,
    service: 'CampusConnect AI API',
    status: database.state === 'connected' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: env.nodeEnv,
    database,
    ai: {
      configured: Boolean(env.geminiApiKey),
      model: env.geminiModel,
      fallbackMode: 'rule-based',
    },
    storage: {
      provider: env.storageProvider,
      maxFileSizeMb: env.maxFileSizeMb,
    },
  });
}
