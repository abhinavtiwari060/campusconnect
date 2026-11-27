import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

process.env.NODE_ENV = 'test';

const { createApp } = await import('../src/app.js');
const { LocalStorageProvider } = await import('../src/services/storage/localStorageProvider.js');

describe('Phase 1 Foundation API & Storage', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('GET /api/health returns service diagnostics without secrets', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(body.service, 'CampusConnect AI API');
    assert.ok(['healthy', 'degraded'].includes(body.status));
    assert.equal(typeof body.database.configured, 'boolean');
    assert.equal(typeof body.ai.configured, 'boolean');
    assert.equal(body.storage.provider, 'local');
    assert.equal(body.ai.apiKey, undefined);
  });

  it('returns 404 JSON payload for unknown API routes', async () => {
    const response = await fetch(`${baseUrl}/api/nonexistent`);
    assert.equal(response.status, 404);

    const body = await response.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/);
  });

  it('LocalStorageProvider saves, serves URL, guards traversal, and deletes files', async () => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'campusconnect-storage-'));
    const provider = new LocalStorageProvider({ baseDir: tempDir });

    try {
      const saved = await provider.saveFile({
        buffer: Buffer.from('sample-image-bytes'),
        originalName: 'broken-lamp.png',
        subfolder: 'complaints',
      });

      assert.equal(saved.provider, 'local');
      assert.match(saved.key, /^complaints\/\d+-[a-f0-9-]+\.png$/);
      assert.equal(saved.url, `/uploads/${saved.key}`);

      assert.throws(() => provider._resolveSafePath('../../etc/passwd'), /Invalid storage key/);

      const deleted = await provider.deleteFile(saved.key);
      assert.equal(deleted, true);

      const deletedAgain = await provider.deleteFile(saved.key);
      assert.equal(deletedAgain, false);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });
});
