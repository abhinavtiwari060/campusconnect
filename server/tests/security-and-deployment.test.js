import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_campusconnect_ai_phase9';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { env } = await import('../src/config/env.js');

describe('Phase 9 Security, Upload Limits & CORS Verification', () => {
  let server;
  let baseUrl;
  const studentId = new mongoose.Types.ObjectId();
  const originals = {};

  before(async () => {
    originals.readyStateDesc = Object.getOwnPropertyDescriptor(
      mongoose.connection,
      'readyState'
    );
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });
    originals.userFindById = User.findById;

    User.findById = async (id) =>
      String(id) === studentId.toString()
        ? { _id: studentId, name: 'Security Tester', email: 'sec@campus.edu', role: 'student' }
        : null;

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        baseUrl = `http://127.0.0.1:${server.address().port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (originals.readyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originals.readyStateDesc);
    }
    User.findById = originals.userFindById;

    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('enforces CORS origin allowlist and handles OPTIONS preflight for Vercel and localhost', async () => {
    for (const allowedOrigin of [
      'https://campusconnect-phi-lime.vercel.app',
      'http://localhost:5173',
    ]) {
      const preflightRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'OPTIONS',
        headers: {
          Origin: allowedOrigin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, Authorization',
        },
      });
      assert.equal(preflightRes.status, 204);
      assert.equal(
        preflightRes.headers.get('access-control-allow-origin'),
        allowedOrigin
      );
      assert.equal(
        preflightRes.headers.get('access-control-allow-credentials'),
        'true'
      );
      const methods = preflightRes.headers.get('access-control-allow-methods') || '';
      for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
        assert.ok(methods.includes(method), `Missing allowed method ${method}`);
      }
      const headers = preflightRes.headers.get('access-control-allow-headers') || '';
      assert.match(headers, /Content-Type/i);
      assert.match(headers, /Authorization/i);

      const allowedRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: allowedOrigin },
      });
      assert.equal(allowedRes.status, 200);
      assert.equal(
        allowedRes.headers.get('access-control-allow-origin'),
        allowedOrigin
      );
    }

    const blockedRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://unauthorized-origin.example.com' },
    });
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  });

  it('rejects missing, malformed, and expired JWT tokens with 401', async () => {
    const missingRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(missingRes.status, 401);

    const invalidRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer not-a-valid-jwt' },
    });
    assert.equal(invalidRes.status, 401);

    const expiredToken = jwt.sign(
      { sub: studentId.toString(), role: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
  });

  it('rejects oversized image uploads (413) and spoofed MIME signatures (400)', async () => {
    const studentToken = jwt.sign(
      { sub: studentId.toString(), role: 'student' },
      process.env.JWT_SECRET
    );

    // 1. Oversized file (> 5 MB)
    const oversizedBuffer = Buffer.alloc(6 * 1024 * 1024, 0xff);
    const bigForm = new FormData();
    bigForm.append('title', 'Broken lamp in hall');
    bigForm.append('description', 'Lighting fixture flickering loudly in hall.');
    bigForm.append('location', 'VIB 502');
    bigForm.append('category', 'Electrical');
    bigForm.append(
      'image',
      new Blob([oversizedBuffer], { type: 'image/png' }),
      'huge.png'
    );

    const bigRes = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: bigForm,
    });
    assert.equal(bigRes.status, 413);

    // 2. Spoofed MIME signature (plain text masquerading as PNG)
    const spoofForm = new FormData();
    spoofForm.append('title', 'Broken lamp in hall');
    spoofForm.append('description', 'Lighting fixture flickering loudly in hall.');
    spoofForm.append('location', 'VIB 502');
    spoofForm.append('category', 'Electrical');
    spoofForm.append(
      'image',
      new Blob([Buffer.from('plain text payload')], { type: 'image/png' }),
      'fake.png'
    );

    const spoofRes = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);
  });
});
