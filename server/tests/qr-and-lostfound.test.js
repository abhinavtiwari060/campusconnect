import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_campusconnect_ai_phase8';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Complaint } = await import('../src/models/Complaint.js');
const { ComplaintUpdate } = await import('../src/models/ComplaintUpdate.js');
const { LostFound } = await import('../src/models/LostFound.js');
const { createSignedLocationToken } = await import(
  '../src/modules/qr/qrService.js'
);
const { findSmartLostFoundMatches } = await import(
  '../src/modules/lostFound/lostFoundMatcher.js'
);

describe('Phase 8 QR Complaint Reporting & Lost & Found', () => {
  let server;
  let baseUrl;

  const student1Id = new mongoose.Types.ObjectId();
  const student2Id = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const lostFoundStore = [];
  const complaintsStore = [];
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
    originals.complaintCreate = Complaint.create;
    originals.updateCreate = ComplaintUpdate.create;
    originals.lfFind = LostFound.find;
    originals.lfCreate = LostFound.create;
    originals.lfFindById = LostFound.findById;
    originals.lfFindByIdAndUpdate = LostFound.findByIdAndUpdate;

    User.findById = async (id) => {
      if (String(id) === student1Id.toString()) {
        return { _id: student1Id, name: 'Aarav Sharma', email: 'aarav@campus.edu', role: 'student' };
      }
      if (String(id) === student2Id.toString()) {
        return { _id: student2Id, name: 'Riya Patel', email: 'riya@campus.edu', role: 'student' };
      }
      if (String(id) === adminId.toString()) {
        return { _id: adminId, name: 'Admin Ops', email: 'admin@campus.edu', role: 'admin' };
      }
      return null;
    };

    Complaint.create = async (doc) => {
      const rec = { _id: new mongoose.Types.ObjectId(), ...doc };
      complaintsStore.push(rec);
      return rec;
    };
    ComplaintUpdate.create = async (doc) => ({ _id: new mongoose.Types.ObjectId(), ...doc });

    const hydrateLf = (row) => ({
      ...row,
      reportedBy:
        String(row.reportedBy) === student1Id.toString()
          ? { _id: student1Id, name: 'Aarav Sharma' }
          : { _id: student2Id, name: 'Riya Patel' },
      async populate() {
        return this;
      },
      async save() {
        const idx = lostFoundStore.findIndex((r) => String(r._id) === String(row._id));
        if (idx >= 0) {
          lostFoundStore[idx] = { ...lostFoundStore[idx], ...this, reportedBy: row.reportedBy };
        }
        return this;
      },
    });

    LostFound.create = async (doc) => {
      const rec = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        connectRequests: [],
        flags: [],
        moderationStatus: 'Active',
        ...doc,
      };
      lostFoundStore.push(rec);
      return hydrateLf(rec);
    };

    LostFound.find = (filter = {}) => {
      const rows = lostFoundStore
        .filter((item) => {
          if (filter.moderationStatus?.$ne && item.moderationStatus === filter.moderationStatus.$ne) {
            return false;
          }
          if (filter.itemType && item.itemType !== filter.itemType) return false;
          if (filter.status && item.status !== filter.status) return false;
          return true;
        })
        .map(hydrateLf);

      return {
        populate() {
          return this;
        },
        sort() {
          return this;
        },
        limit() {
          return this;
        },
        then(resolve) {
          resolve(rows);
        },
      };
    };

    LostFound.findById = (id) => {
      const found = lostFoundStore.find((item) => String(item._id) === String(id)) || null;
      const hydrated = found ? hydrateLf(found) : null;
      return {
        populate: async () => hydrated,
        then: (resolve) => resolve(hydrated),
      };
    };

    LostFound.findByIdAndUpdate = (id, update) => {
      const idx = lostFoundStore.findIndex((item) => String(item._id) === String(id));
      let updated = null;
      if (idx >= 0) {
        lostFoundStore[idx] = { ...lostFoundStore[idx], ...update };
        updated = hydrateLf(lostFoundStore[idx]);
      }
      return {
        populate: async () => updated,
      };
    };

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
    Complaint.create = originals.complaintCreate;
    ComplaintUpdate.create = originals.updateCreate;
    LostFound.find = originals.lfFind;
    LostFound.create = originals.lfCreate;
    LostFound.findById = originals.lfFindById;
    LostFound.findByIdAndUpdate = originals.lfFindByIdAndUpdate;

    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('generates signed QR codes for admin and validates/rejects QR location tokens on backend', async () => {
    const studentToken = jwt.sign(
      { sub: student1Id.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const adminToken = jwt.sign(
      { sub: adminId.toString(), role: 'admin' },
      process.env.JWT_SECRET
    );

    // Students cannot access admin QR list
    const forbiddenQrList = await fetch(`${baseUrl}/api/qr/locations`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(forbiddenQrList.status, 403);

    // Admin gets QR codes including VIB 502, Computer Lab, Library, Main Building, Washroom, Cafeteria
    const adminQrList = await fetch(`${baseUrl}/api/qr/locations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminQrList.status, 200);
    const qrBody = await adminQrList.json();
    const names = qrBody.locations.map((l) => l.name);
    for (const expected of ['VIB 502', 'Computer Lab', 'Library', 'Main Building', 'Washroom', 'Cafeteria']) {
      assert.ok(names.includes(expected), `Missing QR location: ${expected}`);
    }
    assert.ok(qrBody.locations[0].qrDataUrl.startsWith('data:image/png;base64,'));

    // Valid token resolves cleanly
    const vibToken = createSignedLocationToken('LOC-VIB-502');
    const resolveRes = await fetch(
      `${baseUrl}/api/qr/resolve?token=${encodeURIComponent(vibToken)}`
    );
    assert.equal(resolveRes.status, 200);
    const resolved = await resolveRes.json();
    assert.equal(resolved.location.name, 'VIB 502');

    // Tampered token rejected
    const tamperedRes = await fetch(
      `${baseUrl}/api/qr/resolve?token=${encodeURIComponent('LOC-VIB-502.tampered000000000000')}`
    );
    assert.equal(tamperedRes.status, 400);

    // Submitting complaint with tampered qrToken rejected
    const badSubmit = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Broken projector in VIB 502',
        description: 'Projector does not power on when switched on at podium.',
        location: 'VIB 502',
        qrToken: 'LOC-VIB-502.tampered000000000000',
        category: 'Classroom Equipment',
      }),
    });
    assert.equal(badSubmit.status, 400);

    // Submitting complaint with valid qrToken resolves authoritative location
    const goodSubmit = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Broken projector in VIB 502',
        description: 'Projector does not power on when switched on at podium.',
        location: 'Spoofed Name Attempt',
        qrToken: vibToken,
        category: 'Classroom Equipment',
      }),
    });
    assert.equal(goodSubmit.status, 201);
    const createdComplaint = await goodSubmit.json();
    assert.equal(createdComplaint.complaint.location, 'VIB 502');
  });

  it('protects reporter privacy, supports connect requests, AI matching (unconfirmed), and admin moderation', async () => {
    const student1Token = jwt.sign(
      { sub: student1Id.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const student2Token = jwt.sign(
      { sub: student2Id.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const adminToken = jwt.sign(
      { sub: adminId.toString(), role: 'admin' },
      process.env.JWT_SECRET
    );

    // Student 1 reports Lost Dell Laptop Charger
    const lostRes = await fetch(`${baseUrl}/api/lost-found`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${student1Token}`,
      },
      body: JSON.stringify({
        itemName: 'Dell 65W Laptop Charger',
        description: 'Black USB-C Dell charger with blue tape on cable.',
        itemType: 'Lost',
        category: 'Electronics',
        location: 'Library',
      }),
    });
    assert.equal(lostRes.status, 201);
    const lostBody = await lostRes.json();
    assert.equal(lostBody.item.reporterDisplayName, 'Aarav S.');
    assert.equal(lostBody.item.reportedBy, undefined);

    // Student 2 reports Found Dell Charger
    const foundRes = await fetch(`${baseUrl}/api/lost-found`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${student2Token}`,
      },
      body: JSON.stringify({
        itemName: 'Dell USB-C Laptop Charger',
        description: 'Found black Dell laptop charger near Library reading table.',
        itemType: 'Found',
        category: 'Electronics',
        location: 'Library',
      }),
    });
    assert.equal(foundRes.status, 201);
    const foundBody = await foundRes.json();

    // Student 2 sends private connect request to Student 1's Lost item
    const connectRes = await fetch(
      `${baseUrl}/api/lost-found/${lostBody.item._id}/connect`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${student2Token}`,
        },
        body: JSON.stringify({
          note: 'I found a matching Dell USB-C charger at Library table 4.',
        }),
      }
    );
    assert.equal(connectRes.status, 200);
    const connectBody = await connectRes.json();
    // Non-owner does not see raw connectRequests array
    assert.equal(connectBody.item.connectRequests, undefined);
    assert.equal(connectBody.item.hasRequested, true);

    // Owner (Student 1) DOES see incoming connect request
    const ownerListRes = await fetch(`${baseUrl}/api/lost-found`, {
      headers: { Authorization: `Bearer ${student1Token}` },
    });
    const ownerList = await ownerListRes.json();
    const ownerLostItem = ownerList.items.find((i) => i._id === lostBody.item._id);
    assert.equal(ownerLostItem.connectRequests.length, 1);

    // Smart matching returns unconfirmed suggestions only
    const matchesRes = await fetch(
      `${baseUrl}/api/lost-found/${lostBody.item._id}/matches`,
      { headers: { Authorization: `Bearer ${student1Token}` } }
    );
    assert.equal(matchesRes.status, 200);
    const matchesBody = await matchesRes.json();
    assert.ok(matchesBody.matches.length >= 1);
    assert.equal(matchesBody.matches[0].confirmed, false);
    assert.match(matchesBody.matches[0].statusLabel, /Unconfirmed/);

    // Direct smart matcher unit check with mocked Gemini client
    const aiMatch = await findSmartLostFoundMatches(
      {
        targetItem: lostBody.item,
        candidateItems: [foundBody.item],
      },
      {
        clientOverride: {
          models: {
            generateContent: async () => ({
              text: JSON.stringify({
                matches: [
                  {
                    id: String(foundBody.item._id),
                    confidence: 0.89,
                    reason: 'Same brand, cable type, category, and Library location.',
                  },
                ],
              }),
            }),
          },
        },
      }
    );
    assert.equal(aiMatch.source, 'gemini');
    assert.equal(aiMatch.matches[0].confirmed, false);

    // Student cannot delete/moderate listing; Admin can remove inappropriate listing
    const studentDelete = await fetch(
      `${baseUrl}/api/lost-found/${foundBody.item._id}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${student1Token}` },
      }
    );
    assert.equal(studentDelete.status, 403);

    const adminDelete = await fetch(
      `${baseUrl}/api/lost-found/${foundBody.item._id}`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: 'Spam test listing' }),
      }
    );
    assert.equal(adminDelete.status, 200);

    // Removed listing is hidden from student feed
    const afterDeleteRes = await fetch(`${baseUrl}/api/lost-found`, {
      headers: { Authorization: `Bearer ${student1Token}` },
    });
    const afterDelete = await afterDeleteRes.json();
    assert.equal(
      afterDelete.items.some((i) => i._id === foundBody.item._id),
      false
    );
  });
});
