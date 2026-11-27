import { env } from '../../config/env.js';
import { LocalStorageProvider } from './localStorageProvider.js';

function createStorageProvider() {
  if (env.storageProvider === 'local') {
    return new LocalStorageProvider({
      baseDir: env.uploadDir,
      publicPrefix: '/uploads',
    });
  }

  throw new Error(
    `Unsupported STORAGE_PROVIDER "${env.storageProvider}". Only "local" is currently implemented.`
  );
}

export const storageService = createStorageProvider();
