import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_classroom_availability';

const { createApp } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Classroom } = await import('../src/models/Classroom.js');
const { ClassroomSchedule } = await import('../src/models/ClassroomSchedule.js');
const {
  calculateClassroomAvailability,
  filterAndSummarizeClassrooms,
  resolveReferenceTime,
} = await import('../src/services/classroomAvailabilityService.js');

describe('Classroom Availability Service & API', () => {
  it('returns "Schedule unavailable" when a classroom has no timetable in MongoDB', () => {
    const room = {
      _id: new mongoose.Types.ObjectId(),
      roomCode: 'TECH-004',
      name: 'Innovation Room',
      building: 'Technology Block',
      floor: 0,
      roomType: 'Seminar Room',
    };
    const ref = resolveReferenceTime({ dayOfWeek: 1, time: '10:00' });
    const result = calculateClassroomAvailability(room, [], ref);

    assert.equal(result.status, 'Schedule unavailable');
    assert.equal(result.hasTimetable, false);
    assert.equal(result.availableForMinutes, null);
    assert.equal(result.nextClass, null);
    assert.equal(result.availableDurationLabel, 'Schedule unavailable');
  });

  it('marks classroom Occupied during active class and shows next scheduled class', () => {
    const room = {
      _id: new mongoose.Types.ObjectId(),
      roomCode: 'VIB-502',
      name: 'Lecture Room 502',
      building: 'Academic Block VIB',
      floor: 5,
    };
    const schedules = [
      {
        _id: new mongoose.Types.ObjectId(),
        classroomId: room._id,
        courseCode: 'CS301',
        courseName: 'Operating Systems',
        dayOfWeek: 1,
        startTime: '09:00',
        endTime: '10:30',
        startMinutes: 540,
        endMinutes: 630,
        status: 'Scheduled',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        classroomId: room._id,
        courseCode: 'CS305',
        courseName: 'Computer Networks',
        dayOfWeek: 1,
        startTime: '11:30',
        endTime: '13:00',
        startMinutes: 690,
        endMinutes: 780,
        status: 'Scheduled',
      },
    ];

    const ref = resolveReferenceTime({ dayOfWeek: 1, time: '09:45' });
    const result = calculateClassroomAvailability(room, schedules, ref);

    assert.equal(result.status, 'Occupied');
    assert.equal(result.currentClass.courseCode, 'CS301');
    assert.equal(result.minutesUntilFree, 45);
    assert.equal(result.occupiedUntil, '10:30');
    assert.equal(result.nextClass.courseCode, 'CS305');
    assert.equal(result.nextClass.startTime, '11:30');
  });

  it('marks classroom Available with remaining free duration until next scheduled class', () => {
    const room = {
      _id: new mongoose.Types.ObjectId(),
      roomCode: 'AB-101',
      name: 'Lecture Hall 101',
      building: 'Academic Block A',
      floor: 1,
    };
    const schedules = [
      {
        _id: new mongoose.Types.ObjectId(),
        classroomId: room._id,
        courseCode: 'MA101',
        courseName: 'Mathematics',
        dayOfWeek: 2,
        startTime: '14:00',
        endTime: '15:30',
        startMinutes: 840,
        endMinutes: 930,
        status: 'Scheduled',
      },
    ];

    const ref = resolveReferenceTime({ dayOfWeek: 2, time: '12:15' });
    const result = calculateClassroomAvailability(room, schedules, ref);

    assert.equal(result.status, 'Available');
    assert.equal(result.availableForMinutes, 105);
    assert.equal(result.availableUntil, '14:00');
    assert.match(result.availableDurationLabel, /^1h 45m/);
    assert.equal(result.nextClass.courseCode, 'MA101');
    assert.equal(result.nextClass.startTime, '14:00');
  });

  it('frees up slot immediately when a scheduled class is Cancelled', () => {
    const room = {
      _id: new mongoose.Types.ObjectId(),
      roomCode: 'AB-203',
      name: 'Tutorial Room 203',
      building: 'Academic Block A',
      floor: 2,
    };
    const schedules = [
      {
        _id: new mongoose.Types.ObjectId(),
        classroomId: room._id,
        courseCode: 'EC202',
        courseName: 'Digital Logic',
        dayOfWeek: 3,
        startTime: '10:00',
        endTime: '11:00',
        startMinutes: 600,
        endMinutes: 660,
        status: 'Cancelled',
        cancellationReason: 'Faculty away',
      },
      {
        _id: new mongoose.Types.ObjectId(),
        classroomId: room._id,
        courseCode: 'EC205',
        courseName: 'Signals',
        dayOfWeek: 3,
        startTime: '12:00',
        endTime: '13:00',
        startMinutes: 720,
        endMinutes: 780,
        status: 'Scheduled',
      },
    ];

    const ref = resolveReferenceTime({ dayOfWeek: 3, time: '10:30' });
    const result = calculateClassroomAvailability(room, schedules, ref);

    assert.equal(result.status, 'Available');
    assert.equal(result.availableForMinutes, 90);
    assert.equal(result.nextClass.courseCode, 'EC205');
    assert.equal(result.todaySchedules.length, 2);
  });

  it('filters correctly by building, floor, and minimum available duration', () => {
    const rooms = [
      {
        _id: '1',
        roomCode: 'VIB-502',
        name: 'Room 502',
        building: 'Academic Block VIB',
        floor: 5,
        floorLabel: '5th Floor',
        status: 'Available',
        availableForMinutes: 90,
      },
      {
        _id: '2',
        roomCode: 'VIB-504',
        name: 'Room 504',
        building: 'Academic Block VIB',
        floor: 5,
        floorLabel: '5th Floor',
        status: 'Available',
        availableForMinutes: 20,
      },
      {
        _id: '3',
        roomCode: 'AB-101',
        name: 'Hall 101',
        building: 'Academic Block A',
        floor: 1,
        floorLabel: '1st Floor',
        status: 'Occupied',
        availableForMinutes: 0,
      },
      {
        _id: '4',
        roomCode: 'TECH-004',
        name: 'Innovation Room',
        building: 'Technology Block',
        floor: 0,
        floorLabel: 'Ground Floor',
        status: 'Schedule unavailable',
        availableForMinutes: null,
      },
    ];

    const filtered = filterAndSummarizeClassrooms(rooms, {
      building: 'Academic Block VIB',
      floor: '5',
      minAvailableMinutes: '60',
    });

    assert.equal(filtered.summary.total, 4);
    assert.equal(filtered.summary.available, 2);
    assert.equal(filtered.summary.occupied, 1);
    assert.equal(filtered.summary.scheduleUnavailable, 1);
    assert.equal(filtered.classrooms.length, 1);
    assert.equal(filtered.classrooms[0].roomCode, 'VIB-502');
  });
});

describe('Classroom Availability REST API', () => {
  let server;
  let baseUrl;
  const studentId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const roomsStore = [];
  const schedulesStore = [];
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
    originals.roomFind = Classroom.find;
    originals.roomFindById = Classroom.findById;
    originals.roomFindOne = Classroom.findOne;
    originals.roomCreate = Classroom.create;
    originals.roomFindByIdAndUpdate = Classroom.findByIdAndUpdate;
    originals.roomFindByIdAndDelete = Classroom.findByIdAndDelete;
    originals.schedFind = ClassroomSchedule.find;
    originals.schedFindById = ClassroomSchedule.findById;
    originals.schedCreate = ClassroomSchedule.create;
    originals.schedDeleteMany = ClassroomSchedule.deleteMany;
    originals.schedFindByIdAndDelete = ClassroomSchedule.findByIdAndDelete;

    User.findById = async (id) => {
      if (String(id) === String(studentId)) {
        return { _id: studentId, name: 'Student User', role: 'student' };
      }
      if (String(id) === String(adminId)) {
        return { _id: adminId, name: 'Admin User', role: 'admin' };
      }
      return null;
    };

    const wrapChain = (rows) => ({
      sort() {
        return Promise.resolve(rows);
      },
      then(resolve, reject) {
        return Promise.resolve(rows).then(resolve, reject);
      },
    });

    Classroom.find = (filter = {}) => {
      const matched = roomsStore.filter((r) =>
        filter.isActive === undefined ? true : r.isActive === filter.isActive
      );
      return wrapChain(matched);
    };
    Classroom.findById = async (id) =>
      roomsStore.find((r) => String(r._id) === String(id)) || null;
    Classroom.findOne = async (filter = {}) =>
      roomsStore.find((r) => {
        if (filter.roomCode && r.roomCode !== filter.roomCode) return false;
        if (filter._id?.$ne && String(r._id) === String(filter._id.$ne)) return false;
        return true;
      }) || null;
    Classroom.create = async (doc) => {
      const row = {
        _id: new mongoose.Types.ObjectId(),
        isActive: true,
        roomType: 'Classroom',
        ...doc,
      };
      roomsStore.push(row);
      return row;
    };
    Classroom.findByIdAndUpdate = async (id, update) => {
      const idx = roomsStore.findIndex((r) => String(r._id) === String(id));
      if (idx === -1) return null;
      roomsStore[idx] = { ...roomsStore[idx], ...(update.$set || update) };
      return roomsStore[idx];
    };
    Classroom.findByIdAndDelete = async (id) => {
      const idx = roomsStore.findIndex((r) => String(r._id) === String(id));
      if (idx === -1) return null;
      const [removed] = roomsStore.splice(idx, 1);
      return removed;
    };

    const hydrateSchedule = (row) => ({
      ...row,
      async save() {
        const idx = schedulesStore.findIndex((s) => String(s._id) === String(this._id));
        if (idx !== -1) schedulesStore[idx] = { ...this };
        return this;
      },
    });

    ClassroomSchedule.find = (filter = {}) => {
      const matched = schedulesStore.filter((s) => {
        if (filter.classroomId?.$in) {
          if (!filter.classroomId.$in.some((id) => String(id) === String(s.classroomId))) {
            return false;
          }
        } else if (filter.classroomId && String(s.classroomId) !== String(filter.classroomId)) {
          return false;
        }
        if (filter.dayOfWeek !== undefined && s.dayOfWeek !== filter.dayOfWeek) {
          return false;
        }
        if (filter.status && s.status !== filter.status) {
          return false;
        }
        return true;
      });
      return wrapChain(matched);
    };
    ClassroomSchedule.findById = async (id) => {
      const found = schedulesStore.find((s) => String(s._id) === String(id));
      return found ? hydrateSchedule(found) : null;
    };
    ClassroomSchedule.create = async (doc) => {
      const row = { _id: new mongoose.Types.ObjectId(), ...doc };
      schedulesStore.push(row);
      return row;
    };
    ClassroomSchedule.deleteMany = async (filter = {}) => {
      for (let i = schedulesStore.length - 1; i >= 0; i -= 1) {
        if (String(schedulesStore[i].classroomId) === String(filter.classroomId)) {
          schedulesStore.splice(i, 1);
        }
      }
    };
    ClassroomSchedule.findByIdAndDelete = async (id) => {
      const idx = schedulesStore.findIndex((s) => String(s._id) === String(id));
      if (idx === -1) return null;
      const [removed] = schedulesStore.splice(idx, 1);
      return removed;
    };

    const app = createApp();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (originals.readyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', originals.readyStateDesc);
    }
    User.findById = originals.userFindById;
    Classroom.find = originals.roomFind;
    Classroom.findById = originals.roomFindById;
    Classroom.findOne = originals.roomFindOne;
    Classroom.create = originals.roomCreate;
    Classroom.findByIdAndUpdate = originals.roomFindByIdAndUpdate;
    Classroom.findByIdAndDelete = originals.roomFindByIdAndDelete;
    ClassroomSchedule.find = originals.schedFind;
    ClassroomSchedule.findById = originals.schedFindById;
    ClassroomSchedule.create = originals.schedCreate;
    ClassroomSchedule.deleteMany = originals.schedDeleteMany;
    ClassroomSchedule.findByIdAndDelete = originals.schedFindByIdAndDelete;
  });

  it('blocks student from creating classrooms/schedules and allows admin CRUD + cancel', async () => {
    const studentToken = jwt.sign({ sub: studentId.toString(), role: 'student' }, process.env.JWT_SECRET);
    const adminToken = jwt.sign({ sub: adminId.toString(), role: 'admin' }, process.env.JWT_SECRET);

    // Student cannot create classroom
    const forbiddenRes = await fetch(`${baseUrl}/api/classrooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        roomCode: 'VIB-101',
        name: 'Room 101',
        building: 'Academic Block VIB',
        floor: 1,
      }),
    });
    assert.equal(forbiddenRes.status, 403);

    // Admin creates classroom
    const createRoomRes = await fetch(`${baseUrl}/api/classrooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        roomCode: 'VIB-101',
        name: 'Room 101',
        building: 'Academic Block VIB',
        floor: 1,
        capacity: 60,
      }),
    });
    assert.equal(createRoomRes.status, 201);
    const createdRoom = (await createRoomRes.json()).classroom;

    // Without timetable, student sees "Schedule unavailable"
    const beforeSchedRes = await fetch(`${baseUrl}/api/classrooms?dayOfWeek=1&time=10:00`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const beforeData = await beforeSchedRes.json();
    assert.equal(beforeData.classrooms[0].status, 'Schedule unavailable');

    // Admin adds class schedule 09:30 - 11:00 on Monday
    const addSchedRes = await fetch(`${baseUrl}/api/classrooms/${createdRoom._id}/schedules`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        dayOfWeek: 1,
        startTime: '09:30',
        endTime: '11:00',
        courseCode: 'CS101',
        courseName: 'Intro to CS',
      }),
    });
    assert.equal(addSchedRes.status, 201);
    const sched = (await addSchedRes.json()).schedule;

    // Overlapping schedule rejected with 409
    const overlapRes = await fetch(`${baseUrl}/api/classrooms/${createdRoom._id}/schedules`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        dayOfWeek: 1,
        startTime: '10:00',
        endTime: '11:30',
        courseName: 'Overlapping Course',
      }),
    });
    assert.equal(overlapRes.status, 409);

    // During class at Mon 10:00 -> Occupied
    const occRes = await fetch(`${baseUrl}/api/classrooms?dayOfWeek=1&time=10:00`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const occData = await occRes.json();
    assert.equal(occData.classrooms[0].status, 'Occupied');
    assert.equal(occData.classrooms[0].occupiedUntil, '11:00');

    // Admin cancels the schedule -> Mon 10:00 becomes Available
    const cancelRes = await fetch(`${baseUrl}/api/classrooms/schedules/${sched._id}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ cancellationReason: 'Guest seminar moved' }),
    });
    assert.equal(cancelRes.status, 200);

    const afterCancelRes = await fetch(`${baseUrl}/api/classrooms?dayOfWeek=1&time=10:00`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const afterCancelData = await afterCancelRes.json();
    assert.equal(afterCancelData.classrooms[0].status, 'Available');
  });
});
