import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

/**
 * Local disk storage implementation for development.
 * Exposes a provider contract (saveFile, deleteFile, getPublicUrl) so cloud providers can replace it later.
 */
export class LocalStorageProvider {
  constructor({ baseDir, publicPrefix = '/uploads' }) {
    this.baseDir = path.resolve(baseDir);
    this.publicPrefix = publicPrefix.replace(/\/+$/, '');
  }

  async ensureDirectory(targetDir = this.baseDir) {
    await fs.mkdir(targetDir, { recursive: true });
  }

  _sanitizeSegment(segment) {
    return String(segment || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48);
  }

  _resolveSafePath(storageKey) {
    const normalizedKey = String(storageKey || '').replace(/^\/+/, '');
    const resolved = path.resolve(this.baseDir, normalizedKey);
    const relative = path.relative(this.baseDir, resolved);

    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error('Invalid storage key path.');
    }

    return { resolved, normalizedKey: relative.replace(/\\/g, '/') };
  }

  async saveFile({ buffer, originalName = 'file', subfolder = 'general' }) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new Error('Cannot save an empty file buffer.');
    }

    const safeSubfolder = this._sanitizeSegment(subfolder) || 'general';
    const ext = path.extname(originalName).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12);
    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const storageKey = `${safeSubfolder}/${fileName}`;
    const { resolved } = this._resolveSafePath(storageKey);

    await this.ensureDirectory(path.dirname(resolved));
    await fs.writeFile(resolved, buffer);

    return {
      provider: 'local',
      key: storageKey,
      url: this.getPublicUrl(storageKey),
      size: buffer.length,
    };
  }

  async deleteFile(storageKey) {
    const { resolved } = this._resolveSafePath(storageKey);
    try {
      await fs.unlink(resolved);
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return false;
      }
      throw error;
    }
  }

  getPublicUrl(storageKey) {
    const cleanKey = String(storageKey || '').replace(/^\/+/, '').replace(/\\/g, '/');
    return `${this.publicPrefix}/${cleanKey}`;
  }
}
