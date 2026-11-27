import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_campusconnect_ai_phase7';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Complaint } = await import('../src/models/Complaint.js');
const { ComplaintUpdate } = await import('../src/models/ComplaintUpdate.js');

describe('Phase 7 Admin Dashboard, Analytics & Pagination', () => {
  let server;
  let baseUrl;

  const adminId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const originals = {};

  const sampleComplaints = [
    {
      _id: new mongoose.Types.ObjectId(),
      complaintId: 'CC-2026-A1',
      title: 'Lab router offline',
      category: 'Internet and Wi-Fi',
      priority: 'Critical',
      status: 'Pending',
      assignedDepartment: 'IT Support',
      location: 'Computer Center & Labs',
      userId: studentId,
      createdAt: new Date('2026-11-01T10:00:00Z'),
      updatedAt: new Date('2026-11-01T10:00:00Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      complaintId: 'CC-2026-A2',
      title: 'Projector lamp dim',
      category: 'Classroom Equipment',
      priority: 'High',
      status: 'Assigned',
      assignedDepartment: 'IT Support',
      location: 'Academic Block A',
      userId: studentId,
      createdAt: new Date('2026-11-02T10:00:00Z'),
      updatedAt: new Date('2026-11-02T12:00:00Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      complaintId: 'CC-2026-A3',
      title: 'Sink pipe leaking',
      category: 'Plumbing',
      priority: 'Medium',
      status: 'Resolved',
      assignedDepartment: 'Plumbing & Utilities',
      location: 'Main Cafeteria',
      userId: studentId,
      createdAt: new Date('2026-11-03T10:00:00Z'),
      updatedAt: new Date('2026-11-03T16:00:00Z'), // 6 hours resolution time
    },
  ];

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
    originals.complaintCountDocuments = Complaint.countDocuments;
    originals.complaintAggregate = Complaint.aggregate;
    originals.complaintFind = Complaint.find;
    originals.complaintFindOne = Complaint.findOne;
    originals.updateCreate = ComplaintUpdate.create;

    User.findById = async (id) => {
      if (String(id) === adminId.toString()) {
        return { _id: adminId, name: 'Admin User', email: 'admin@campus.edu', role: 'admin' };
      }
      if (String(id) === studentId.toString()) {
        return { _id: studentId, name: 'Student User', email: 'student@campus.edu', role: 'student' };
      }
      return null;
    };

    Complaint.countDocuments = async (filter = {}) => {
      return sampleComplaints.filter((c) => {
        if (filter.status && c.status !== filter.status) return false;
        if (filter.category && c.category !== filter.category) return false;
        if (filter.priority && c.priority !== filter.priority) return false;
        return true;
      }).length;
    };

    Complaint.aggregate = async (pipeline) => {
      const firstStage = pipeline[0];
      if (firstStage?.$group?._id === '$status') {
        return [
          { _id: 'Pending', count: 1 },
          { _id: 'Assigned', count: 1 },
          { _id: 'Resolved', count: 1 },
        ];
      }
      if (firstStage?.$group?._id === '$priority') {
        return [
          { _id: 'Critical', count: 1 },
          { _id: 'High', count: 1 },
          { _id: 'Medium', count: 1 },
        ];
      }
      if (firstStage?.$group?._id === '$category') {
        return [
          { _id: 'Internet and Wi-Fi', total: 1, resolved: 0, open: 1 },
          { _id: 'Classroom Equipment', total: 1, resolved: 0, open: 1 },
          { _id: 'Plumbing', total: 1, resolved: 1, open: 0 },
        ];
      }
      if (firstStage?.$group?._id === '$assignedDepartment') {
        return [
          { _id: 'IT Support', total: 2, active: 2, resolved: 0 },
          { _id: 'Plumbing & Utilities', total: 1, active: 0, resolved: 1 },
        ];
      }
      if (firstStage?.$group?._id?.$dateToString) {
        return [{ _id: '2026-11', reported: 3, resolved: 1 }];
      }
      if (firstStage?.$match?.status === 'Resolved') {
        return [{ _id: null, avgResolutionMs: 6 * 3_600_000, resolvedCount: 1 }];
      }
      return [];
    };

    Complaint.find = (filter = {}) => {
      let rows = sampleComplaints.filter((c) => {
        if (filter.status && c.status !== filter.status) return false;
        if (filter.category && c.category !== filter.category) return false;
        if (filter.priority && c.priority !== filter.priority) return false;
        return true;
      });
      let skipVal = 0;
      let limitVal = rows.length;
      const queryObj = {
        populate() {
          return this;
        },
        sort(spec) {
          const [key, dir] = Object.entries(spec)[0] || ['createdAt', -1];
          rows = [...rows].sort((a, b) =>
            a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0
          );
          return this;
        },
        skip(n) {
          skipVal = n;
          return this;
        },
        limit(n) {
          limitVal = n;
          return this;
        },
        then(resolve) {
          resolve(rows.slice(skipVal, skipVal + limitVal));
        },
      };
      return queryObj;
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
    Complaint.countDocuments = originals.complaintCountDocuments;
    Complaint.aggregate = originals.complaintAggregate;
    Complaint.find = originals.complaintFind;
    Complaint.findOne = originals.complaintFindOne;
    ComplaintUpdate.create = originals.updateCreate;

    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('computes dashboard statistics, 5 chart datasets, and performance metrics for admins while blocking students', async () => {
    const studentToken = jwt.sign(
      { sub: studentId.toString(), role: 'student' },
      process.env.JWT_SECRET
    );
    const adminToken = jwt.sign(
      { sub: adminId.toString(), role: 'admin' },
      process.env.JWT_SECRET
    );

    const studentAttempt = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentAttempt.status, 403);

    const res = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    const { analytics } = body;

    assert.equal(analytics.summary.totalComplaints, 3);
    assert.equal(analytics.summary.pending, 1);
    assert.equal(analytics.summary.assigned, 1);
    assert.equal(analytics.summary.inProgress, 0);
    assert.equal(analytics.summary.resolved, 1);
    assert.equal(analytics.summary.critical, 1);

    assert.equal(analytics.performance.averageResolutionHours, 6);
    assert.equal(analytics.performance.unresolvedCount, 2);
    assert.equal(analytics.performance.mostFrequentCategory, 'Internet and Wi-Fi');
    assert.equal(analytics.performance.resolutionPercentage, 33.3);
    assert.equal(analytics.performance.departmentCount, 2);

    assert.equal(analytics.byCategory.length, 3);
    assert.equal(analytics.byPriority.length, 4);
    assert.equal(analytics.monthlyTrends.length, 1);
    assert.equal(analytics.byDepartment.length, 2);
    assert.equal(analytics.byStatus.length, 4);
  });

  it('supports filtering, sorting, and pagination on GET /api/complaints', async () => {
    const adminToken = jwt.sign(
      { sub: adminId.toString(), role: 'admin' },
      process.env.JWT_SECRET
    );

    const page1Res = await fetch(
      `${baseUrl}/api/complaints?page=1&limit=2&sortBy=createdAt&sortOrder=asc`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(page1Res.status, 200);
    const page1 = await page1Res.json();
    assert.equal(page1.complaints.length, 2);
    assert.equal(page1.complaints[0].complaintId, 'CC-2026-A1');
    assert.equal(page1.pagination.totalItems, 3);
    assert.equal(page1.pagination.totalPages, 2);

    const filteredRes = await fetch(
      `${baseUrl}/api/complaints?status=Assigned&category=Classroom%20Equipment`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(filteredRes.status, 200);
    const filtered = await filteredRes.json();
    assert.equal(filtered.complaints.length, 1);
    assert.equal(filtered.complaints[0].complaintId, 'CC-2026-A2');
  });
});
