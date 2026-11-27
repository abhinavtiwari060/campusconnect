import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { storageService } from './services/storage/storageService.js';

async function bootstrap() {
  if (!env.jwtSecret) {
    console.warn(
      '[security] JWT_SECRET is not set. Authentication endpoints will reject requests until configured.'
    );
  }

  if (typeof storageService.ensureDirectory === 'function') {
    await storageService.ensureDirectory();
  }

  await connectDatabase();

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[server] CampusConnect AI API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((error) => {
  console.error('[server] Fatal startup error:', error);
  process.exit(1);
});
