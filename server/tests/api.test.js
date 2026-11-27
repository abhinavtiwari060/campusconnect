import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_campusconnect_ai_phase3';
process.env.GEMINI_API_KEY = '';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Complaint } = await import('../src/models/Complaint.js');
const { ComplaintUpdate } = await import('../src/models/ComplaintUpdate.js');
const { CampusInfo } = await import('../src/models/CampusInfo.js');
const { LostFound } = await import('../src/models/LostFound.js');
const { hasValidImageSignature } = await import('../src/middleware/uploadMiddleware.js');
const {
  analyzeComplaintWithAi,
  chatWithCampusAssistant,
} = await import('../src/services/ai/geminiService.js');
const { validateRegisterInput } = await import('../src/utils/validators.js');

describe('Phase 3 Backend API, Auth, Validation & AI Fallback', () => {
  let server;
  let baseUrl;

  const studentAId = new mongoose.Types.ObjectId();
  const studentBId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const usersStore = [];
  const complaintsStore = [];
  const updatesStore = [];
  const lostFoundStore = [];
  const campusInfoStore = [
    {
      _id: new mongoose.Types.ObjectId(),
      title: 'Central Library',
      category: 'Academic Facilities',
      description: 'Main study hall and archives.',
      location: 'North Quad',
      timings: '7:30 AM - 11:00 PM',
      contactInformation: 'library@campus.edu',
    },
  ];

  const originals = {};
  const createdUploadDirs = [];

  before(async () => {
    const passwordHash = await bcrypt.hash('StudentPass123!', 10);
    const adminHash = await bcrypt.hash('AdminPass123!', 10);

    usersStore.push(
      {
        _id: studentAId,
        name: 'Aarav Student',
        email: 'aarav@campus.edu',
        passwordHash,
        role: 'student',
        department: 'CSE',
        createdAt: new Date(),
      },
      {
        _id: studentBId,
        name: 'Riya Student',
        email: 'riya@campus.edu',
        passwordHash,
        role: 'student',
        department: 'ECE',
        createdAt: new Date(),
      },
      {
        _id: adminId,
        name: 'Campus Admin',
        email: 'admin@campus.edu',
        passwordHash: adminHash,
        role: 'admin',
        department: 'Operations',
        createdAt: new Date(),
      }
    );

    // Simulate active mongoose connection readyState for controller & middleware tests
    originals.readyStateDesc = Object.getOwnPropertyDescriptor(
      mongoose.connection,
      'readyState'
    );
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });

    originals.userFindOne = User.findOne;
    originals.userFindById = User.findById;
    originals.userCreate = User.create;
    originals.complaintCreate = Complaint.create;
    originals.complaintFind = Complaint.find;
    originals.complaintFindById = Complaint.findById;
    originals.complaintFindOne = Complaint.findOne;
    originals.complaintCountDocuments = Complaint.countDocuments;
    originals.complaintAggregate = Complaint.aggregate;
    originals.updateCreate = ComplaintUpdate.create;
    originals.updateFind = ComplaintUpdate.find;
    originals.campusInfoFind = CampusInfo.find;
    originals.lostFoundFind = LostFound.find;
    originals.lostFoundCreate = LostFound.create;

    User.findOne = ({ email }) => {
      const found = usersStore.find((u) => u.email === email) || null;
      return {
        select: async () => found,
        then: (resolve) => resolve(found),
      };
    };
    User.findById = async (id) =>
      usersStore.find((u) => u._id.toString() === String(id)) || null;
    User.create = async (doc) => {
      const created = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...doc };
      usersStore.push(created);
      return created;
    };

    const wrapQuery = (rows) => ({
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      lean: async () => rows,
      then: (resolve) => resolve(rows),
    });

    Complaint.create = async (doc) => {
      const record = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...doc,
        async save() {
          this.updatedAt = new Date();
          return this;
        },
      };
      complaintsStore.push(record);
      return record;
    };
    Complaint.find = (filter = {}) => {
      const rows = complaintsStore.filter((c) => {
        if (filter.userId && !c.userId.equals(filter.userId)) return false;
        if (filter.status && c.status !== filter.status) return false;
        return true;
      });
      return wrapQuery(rows);
    };
    Complaint.findById = (id) => {
      const found =
        complaintsStore.find((c) => c._id.toString() === String(id)) || null;
      const hydrated = found
        ? {
            ...found,
            userId: usersStore.find((u) => u._id.equals(found.userId)) || found.userId,
            save: async () => {
              found.status = hydrated.status;
              found.priority = hydrated.priority;
              found.assignedDepartment = hydrated.assignedDepartment;
              return hydrated;
            },
          }
        : null;
      return {
        populate: async () => hydrated,
      };
    };
    Complaint.findOne = ({ complaintId }) => {
      const found =
        complaintsStore.find((c) => c.complaintId === complaintId) || null;
      const hydrated = found
        ? {
            ...found,
            userId: usersStore.find((u) => u._id.equals(found.userId)) || found.userId,
            save: async () => {
              found.status = hydrated.status;
              found.priority = hydrated.priority;
              found.assignedDepartment = hydrated.assignedDepartment;
              return hydrated;
            },
          }
        : null;
      return {
        populate: async () => hydrated,
      };
    };
    Complaint.countDocuments = async () => complaintsStore.length;
    Complaint.aggregate = async () => [];

    ComplaintUpdate.create = async (doc) => {
      const rec = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        ...doc,
        populate: async () => rec,
      };
      updatesStore.push(rec);
      return rec;
    };
    ComplaintUpdate.find = ({ complaintId }) =>
      wrapQuery(updatesStore.filter((u) => u.complaintId.equals(complaintId)));

    CampusInfo.find = () => wrapQuery(campusInfoStore);
    LostFound.find = () => wrapQuery(lostFoundStore);
    LostFound.create = async (doc) => {
      const rec = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        ...doc,
        populate: async () => rec,
      };
      lostFoundStore.push(rec);
      return rec;
    };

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
    if (originals.readyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originals.readyStateDesc);
    }
    User.findOne = originals.userFindOne;
    User.findById = originals.userFindById;
    User.create = originals.userCreate;
    Complaint.create = originals.complaintCreate;
    Complaint.find = originals.complaintFind;
    Complaint.findById = originals.complaintFindById;
    Complaint.findOne = originals.complaintFindOne;
    Complaint.countDocuments = originals.complaintCountDocuments;
    Complaint.aggregate = originals.complaintAggregate;
    ComplaintUpdate.create = originals.updateCreate;
    ComplaintUpdate.find = originals.updateFind;
    CampusInfo.find = originals.campusInfoFind;
    LostFound.find = originals.lostFoundFind;
    LostFound.create = originals.lostFoundCreate;

    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });

    for (const dir of createdUploadDirs) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it('rejects public admin registration and validates image signatures', () => {
    assert.throws(
      () =>
        validateRegisterInput({
          name: 'Hacker',
          email: 'hacker@campus.edu',
          password: 'Password123!',
          role: 'admin',
        }),
      /Public administrator registration is not permitted/
    );

    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const fakeText = Buffer.from('not-actually-an-image-file');

    assert.equal(hasValidImageSignature(validPng), true);
    assert.equal(hasValidImageSignature(fakeText), false);
  });

  it('registers student, logs in, returns /auth/me, and blocks invalid credentials', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'New Student',
        email: 'newstudent@campus.edu',
        password: 'StrongPassword123!',
        department: 'IT',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.role, 'student');
    assert.equal(regBody.user.passwordHash, undefined);
    assert.ok(regBody.token);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav@campus.edu',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(badLogin.status, 401);

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${regBody.token}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = await meRes.json();
    assert.equal(meBody.user.email, 'newstudent@campus.edu');
  });

  it('enforces student vs admin complaint access and status updates', async () => {
    const studentAToken = jwt.sign(
      { sub: studentAId.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const studentBToken = jwt.sign(
      { sub: studentBId.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const adminToken = jwt.sign(
      { sub: adminId.toString(), role: 'admin' },
      process.env.JWT_SECRET
    );

    // Student A submits complaint
    const createRes = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentAToken}`,
      },
      body: JSON.stringify({
        title: 'Wi-Fi access point offline in Block C',
        description:
          'Complete Wi-Fi outage across rooms 301 to 320 since early morning.',
        category: 'Internet and Wi-Fi',
        location: 'Hostel Block C · 3rd Floor',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const ticketId = created.complaint.complaintId;
    assert.ok(ticketId.startsWith('CC-'));
    assert.equal(created.complaint.aiAnalysis.source, 'rule-based');

    // Student A sees own complaints
    const myRes = await fetch(`${baseUrl}/api/complaints/my`, {
      headers: { Authorization: `Bearer ${studentAToken}` },
    });
    assert.equal(myRes.status, 200);
    const myBody = await myRes.json();
    assert.equal(myBody.complaints.length, 1);

    // Student B cannot view Student A's complaint
    const forbiddenDetail = await fetch(`${baseUrl}/api/complaints/${ticketId}`, {
      headers: { Authorization: `Bearer ${studentBToken}` },
    });
    assert.equal(forbiddenDetail.status, 403);

    // Student cannot list all complaints or update status
    const forbiddenAll = await fetch(`${baseUrl}/api/complaints`, {
      headers: { Authorization: `Bearer ${studentAToken}` },
    });
    assert.equal(forbiddenAll.status, 403);

    const forbiddenPatch = await fetch(
      `${baseUrl}/api/complaints/${ticketId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studentAToken}`,
        },
        body: JSON.stringify({ status: 'Resolved' }),
      }
    );
    assert.equal(forbiddenPatch.status, 403);

    // Admin can view, update status, and fetch analytics
    const adminPatch = await fetch(
      `${baseUrl}/api/complaints/${ticketId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          status: 'In Progress',
          comment: 'Technician assigned to Block C PoE switch.',
        }),
      }
    );
    assert.equal(adminPatch.status, 200);
    const patchBody = await adminPatch.json();
    assert.equal(patchBody.complaint.status, 'In Progress');
    assert.equal(patchBody.update.oldStatus, 'Pending');
    assert.equal(patchBody.update.newStatus, 'In Progress');

    const analyticsRes = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(analyticsRes.status, 200);
    const analyticsBody = await analyticsRes.json();
    assert.equal(analyticsBody.analytics.summary.totalComplaints, 1);
  });

  it('handles AI analyze, AI chat, Lost & Found, and CampusInfo endpoints', async () => {
    const studentToken = jwt.sign(
      { sub: studentAId.toString(), role: 'student' },
      process.env.JWT_SECRET
    );

    const aiAnalyzeRes = await fetch(`${baseUrl}/api/ai/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'Electric spark in Chemistry Lab socket',
        description: 'Sparking wall socket near workbench 4 creating safety risk.',
        location: 'Science Block · Lab 2',
      }),
    });
    assert.equal(aiAnalyzeRes.status, 200);
    const aiBody = await aiAnalyzeRes.json();
    assert.equal(aiBody.analysis.priority, 'Critical');
    assert.equal(aiBody.analysis.category, 'Electrical');
    assert.equal(aiBody.analysis.source, 'rule-based');
    assert.equal(aiBody.analysis.fallbackUsed, true);

    const chatRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ message: 'What are Central Library hours?' }),
    });
    assert.equal(chatRes.status, 200);
    const chatBody = await chatRes.json();
    assert.match(chatBody.reply, /Central Library/);

    const lfCreate = await fetch(`${baseUrl}/api/lost-found`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        itemName: 'Silver Laptop Charger',
        description: 'Left on reading table 4 in Central Library.',
        itemType: 'Lost',
        location: 'Central Library',
      }),
    });
    assert.equal(lfCreate.status, 201);

    const lfList = await fetch(`${baseUrl}/api/lost-found`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(lfList.status, 200);
    const lfBody = await lfList.json();
    assert.equal(lfBody.items.length, 1);

    // Direct unit check on AI helpers
    const directChat = await chatWithCampusAssistant({
      message: 'Where is the library?',
      campusInfoList: campusInfoStore,
    });
    assert.equal(directChat.fallbackUsed, true);

    const directAnalyze = await analyzeComplaintWithAi({
      title: 'Water pipe leaking',
      description: 'Water leaking rapidly on second floor washroom.',
    });
    assert.equal(directAnalyze.category, 'Plumbing');
  });

  it('completes full Student -> Image Upload -> Admin Update -> Student Sees Update workflow', async () => {
    // 1. Student logs in
    const studentLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav@campus.edu',
        password: 'StudentPass123!',
      }),
    });
    assert.equal(studentLoginRes.status, 200);
    const studentAuth = await studentLoginRes.json();

    // 2. Student submits complaint with a valid PNG upload via multipart FormData
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ]);
    const form = new FormData();
    form.append('title', 'Projector bulb burned out in Hall 101');
    form.append(
      'description',
      'Classroom projector displays no image and lamp indicator flashes red.'
    );
    form.append('location', 'Academic Block A');
    form.append('category', 'Classroom Equipment');
    form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'projector.png');

    const submitRes = await fetch(`${baseUrl}/api/complaints`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentAuth.token}` },
      body: form,
    });
    assert.equal(submitRes.status, 201);
    const submitted = await submitRes.json();
    const ticketId = submitted.complaint.complaintId;
    assert.match(submitted.complaint.imageUrl, /^\/uploads\/complaints\/.*\.png$/);

    const savedUploadRel = submitted.complaint.imageUrl.replace(/^\/uploads\//, '');
    const savedUploadPath = path.resolve(process.cwd(), 'uploads', savedUploadRel);
    createdUploadDirs.push(path.resolve(process.cwd(), 'uploads'));

    const stat = await fs.stat(savedUploadPath);
    assert.ok(stat.size > 0);

    // 3. Admin logs in
    const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@campus.edu',
        password: 'AdminPass123!',
      }),
    });
    assert.equal(adminLoginRes.status, 200);
    const adminAuth = await adminLoginRes.json();
    assert.equal(adminAuth.user.role, 'admin');

    // 4. Admin views complaint & updates department, status, and comment
    const adminListRes = await fetch(`${baseUrl}/api/complaints`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` },
    });
    assert.equal(adminListRes.status, 200);
    const adminList = await adminListRes.json();
    assert.ok(adminList.complaints.some((c) => c.complaintId === ticketId));

    const updateRes = await fetch(
      `${baseUrl}/api/complaints/${ticketId}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminAuth.token}`,
        },
        body: JSON.stringify({
          status: 'Resolved',
          assignedDepartment: 'IT Support',
          priority: 'High',
          comment: 'Replaced projector lamp assembly and verified display.',
        }),
      }
    );
    assert.equal(updateRes.status, 200);

    // 5. Student refreshes My Complaints and Complaint Details and sees updated status + comment
    const studentDetailRes = await fetch(`${baseUrl}/api/complaints/${ticketId}`, {
      headers: { Authorization: `Bearer ${studentAuth.token}` },
    });
    assert.equal(studentDetailRes.status, 200);
    const studentDetail = await studentDetailRes.json();
    assert.equal(studentDetail.complaint.status, 'Resolved');
    assert.equal(studentDetail.complaint.assignedDepartment, 'IT Support');
    assert.equal(studentDetail.complaint.priority, 'High');
    assert.ok(
      studentDetail.updates.some(
        (u) =>
          u.newStatus === 'Resolved' &&
          u.comment.includes('Replaced projector lamp assembly')
      )
    );
  });
});
