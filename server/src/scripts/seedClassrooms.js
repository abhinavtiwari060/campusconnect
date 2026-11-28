import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Classroom } from '../models/Classroom.js';
import { ClassroomSchedule } from '../models/ClassroomSchedule.js';
import { parseTimeToMinutes } from '../services/classroomAvailabilityService.js';

const SAMPLE_CLASSROOMS = [
  {
    roomCode: 'VIB-502',
    name: 'Lecture Room 502',
    building: 'Academic Block VIB',
    floor: 5,
    capacity: 75,
    roomType: 'Classroom',
  },
  {
    roomCode: 'VIB-504',
    name: 'Smart Classroom 504',
    building: 'Academic Block VIB',
    floor: 5,
    capacity: 60,
    roomType: 'Classroom',
  },
  {
    roomCode: 'AB-101',
    name: 'Lecture Hall 101',
    building: 'Academic Block A',
    floor: 1,
    capacity: 120,
    roomType: 'Lecture Hall',
  },
  {
    roomCode: 'AB-203',
    name: 'Tutorial Room 203',
    building: 'Academic Block A',
    floor: 2,
    capacity: 40,
    roomType: 'Tutorial Room',
  },
  {
    roomCode: 'BB-102',
    name: 'Seminar Room B-102',
    building: 'Academic Block B',
    floor: 1,
    capacity: 50,
    roomType: 'Seminar Room',
  },
  {
    roomCode: 'TECH-CL101',
    name: 'Computing Lab 101',
    building: 'Technology Block',
    floor: 1,
    capacity: 65,
    roomType: 'Computer Lab',
  },
  {
    roomCode: 'TECH-004',
    name: 'Innovation Room G-04',
    building: 'Technology Block',
    floor: 0,
    capacity: 45,
    roomType: 'Seminar Room',
    // Intentionally left without timetable entries to reflect missing schedule state
    skipTimetable: true,
  },
];

// Days: 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
const SAMPLE_SCHEDULES_BY_ROOM = {
  'VIB-502': [
    { dayOfWeek: 1, startTime: '09:00', endTime: '10:30', courseCode: 'CS301', courseName: 'Operating Systems', instructor: 'Dr. A. Mehta' },
    { dayOfWeek: 1, startTime: '11:00', endTime: '12:30', courseCode: 'CS305', courseName: 'Computer Networks', instructor: 'Prof. R. Iyer' },
    { dayOfWeek: 1, startTime: '14:00', endTime: '15:30', courseCode: 'CS310', courseName: 'Software Engineering', instructor: 'Dr. N. Verma' },
    { dayOfWeek: 2, startTime: '09:30', endTime: '11:00', courseCode: 'CS301', courseName: 'Operating Systems', instructor: 'Dr. A. Mehta' },
    { dayOfWeek: 2, startTime: '13:30', endTime: '15:00', courseCode: 'CS312', courseName: 'Database Systems', instructor: 'Prof. S. Rao' },
    { dayOfWeek: 3, startTime: '09:00', endTime: '10:30', courseCode: 'CS305', courseName: 'Computer Networks', instructor: 'Prof. R. Iyer' },
    { dayOfWeek: 3, startTime: '11:30', endTime: '13:00', courseCode: 'CS310', courseName: 'Software Engineering', instructor: 'Dr. N. Verma' },
    { dayOfWeek: 4, startTime: '10:00', endTime: '11:30', courseCode: 'CS312', courseName: 'Database Systems', instructor: 'Prof. S. Rao' },
    { dayOfWeek: 4, startTime: '14:00', endTime: '15:30', courseCode: 'CS301', courseName: 'Operating Systems', instructor: 'Dr. A. Mehta' },
    { dayOfWeek: 5, startTime: '09:00', endTime: '10:30', courseCode: 'CS310', courseName: 'Software Engineering', instructor: 'Dr. N. Verma' },
    { dayOfWeek: 6, startTime: '10:00', endTime: '11:30', courseCode: 'CS399', courseName: 'Technical Seminar', instructor: 'Prof. R. Iyer' },
    { dayOfWeek: 6, startTime: '14:00', endTime: '15:30', courseCode: 'CS312', courseName: 'Database Systems Lab Prep', instructor: 'Prof. S. Rao' },
  ],
  'VIB-504': [
    { dayOfWeek: 1, startTime: '10:00', endTime: '11:30', courseCode: 'AI201', courseName: 'Artificial Intelligence', instructor: 'Dr. P. Kulkarni' },
    { dayOfWeek: 2, startTime: '10:00', endTime: '11:30', courseCode: 'AI204', courseName: 'Machine Learning', instructor: 'Dr. P. Kulkarni' },
    { dayOfWeek: 3, startTime: '14:00', endTime: '15:30', courseCode: 'AI201', courseName: 'Artificial Intelligence', instructor: 'Dr. P. Kulkarni' },
    { dayOfWeek: 4, startTime: '11:00', endTime: '12:30', courseCode: 'AI204', courseName: 'Machine Learning', instructor: 'Dr. P. Kulkarni' },
    { dayOfWeek: 5, startTime: '14:00', endTime: '15:30', courseCode: 'AI210', courseName: 'Applied NLP', instructor: 'Prof. M. Kapoor' },
    { dayOfWeek: 6, startTime: '13:30', endTime: '15:00', courseCode: 'AI210', courseName: 'Applied NLP Workshop', instructor: 'Prof. M. Kapoor' },
  ],
  'AB-101': [
    { dayOfWeek: 1, startTime: '08:30', endTime: '10:00', courseCode: 'MA101', courseName: 'Engineering Mathematics I', instructor: 'Dr. V. Nair' },
    { dayOfWeek: 1, startTime: '12:00', endTime: '13:30', courseCode: 'PH102', courseName: 'Applied Physics', instructor: 'Dr. K. Joshi' },
    { dayOfWeek: 2, startTime: '08:30', endTime: '10:00', courseCode: 'MA101', courseName: 'Engineering Mathematics I', instructor: 'Dr. V. Nair' },
    { dayOfWeek: 3, startTime: '10:00', endTime: '11:30', courseCode: 'PH102', courseName: 'Applied Physics', instructor: 'Dr. K. Joshi' },
    { dayOfWeek: 4, startTime: '08:30', endTime: '10:00', courseCode: 'MA101', courseName: 'Engineering Mathematics I', instructor: 'Dr. V. Nair' },
    { dayOfWeek: 5, startTime: '10:00', endTime: '11:30', courseCode: 'HS104', courseName: 'Technical Communication', instructor: 'Prof. D. Sen' },
    { dayOfWeek: 6, startTime: '09:30', endTime: '11:00', courseCode: 'HS104', courseName: 'Technical Communication', instructor: 'Prof. D. Sen' },
    { dayOfWeek: 6, startTime: '15:30', endTime: '17:00', courseCode: 'MA101', courseName: 'Mathematics Doubt Clinic', instructor: 'Dr. V. Nair' },
  ],
  'AB-203': [
    { dayOfWeek: 1, startTime: '15:00', endTime: '16:30', courseCode: 'EC202', courseName: 'Digital Logic Tutorial', instructor: 'Prof. T. Menon' },
    { dayOfWeek: 3, startTime: '15:00', endTime: '16:30', courseCode: 'EC202', courseName: 'Digital Logic Tutorial', instructor: 'Prof. T. Menon' },
    { dayOfWeek: 5, startTime: '11:00', endTime: '12:30', courseCode: 'EC205', courseName: 'Signals & Systems', instructor: 'Dr. H. Roy' },
    { dayOfWeek: 6, startTime: '11:30', endTime: '13:00', courseCode: 'EC205', courseName: 'Signals Problem Session', instructor: 'Dr. H. Roy' },
  ],
  'BB-102': [
    { dayOfWeek: 2, startTime: '15:00', endTime: '16:30', courseCode: 'MG301', courseName: 'Engineering Economics', instructor: 'Prof. L. Deshmukh' },
    { dayOfWeek: 4, startTime: '15:00', endTime: '16:30', courseCode: 'MG301', courseName: 'Engineering Economics', instructor: 'Prof. L. Deshmukh' },
    { dayOfWeek: 6, startTime: '16:00', endTime: '17:30', courseCode: 'MG310', courseName: 'Product Strategy Seminar', instructor: 'Prof. L. Deshmukh' },
  ],
  'TECH-CL101': [
    { dayOfWeek: 1, startTime: '14:00', endTime: '16:00', courseCode: 'CS202L', courseName: 'Data Structures Lab', instructor: 'Prof. S. Rao' },
    { dayOfWeek: 2, startTime: '14:00', endTime: '16:00', courseCode: 'CS305L', courseName: 'Networking Lab', instructor: 'Prof. R. Iyer' },
    { dayOfWeek: 3, startTime: '14:00', endTime: '16:00', courseCode: 'CS312L', courseName: 'DBMS Lab', instructor: 'Prof. S. Rao' },
    { dayOfWeek: 4, startTime: '14:00', endTime: '16:00', courseCode: 'CS301L', courseName: 'OS Kernel Lab', instructor: 'Dr. A. Mehta' },
    { dayOfWeek: 5, startTime: '14:00', endTime: '16:00', courseCode: 'AI204L', courseName: 'ML Practicum', instructor: 'Dr. P. Kulkarni' },
    { dayOfWeek: 6, startTime: '13:00', endTime: '15:00', courseCode: 'CS202L', courseName: 'Open Coding Lab', instructor: 'Prof. S. Rao' },
  ],
};

async function seedClassrooms() {
  if (!env.mongodbUri) {
    console.error('[seed:classrooms] MONGODB_URI must be configured in server/.env.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  let roomCount = 0;
  let scheduleCount = 0;

  for (const roomDef of SAMPLE_CLASSROOMS) {
    const { skipTimetable, ...roomFields } = roomDef;
    const room = await Classroom.findOneAndUpdate(
      { roomCode: roomFields.roomCode },
      { $set: { ...roomFields, isActive: true } },
      { upsert: true, new: true }
    );
    roomCount += 1;

    if (skipTimetable) {
      await ClassroomSchedule.deleteMany({ classroomId: room._id });
      continue;
    }

    const slots = SAMPLE_SCHEDULES_BY_ROOM[room.roomCode] || [];
    for (const slot of slots) {
      const startMinutes = parseTimeToMinutes(slot.startTime);
      const endMinutes = parseTimeToMinutes(slot.endTime, { allow24: true });
      await ClassroomSchedule.findOneAndUpdate(
        {
          classroomId: room._id,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        },
        {
          $set: {
            classroomId: room._id,
            courseCode: slot.courseCode,
            courseName: slot.courseName,
            instructor: slot.instructor,
            dayOfWeek: slot.dayOfWeek,
            startTime: slot.startTime,
            endTime: slot.endTime,
            startMinutes,
            endMinutes,
            status: 'Scheduled',
            cancellationReason: '',
            cancelledAt: null,
            cancelledBy: null,
          },
        },
        { upsert: true, new: true }
      );
      scheduleCount += 1;
    }
  }

  console.log(
    `[seed:classrooms] Upserted ${roomCount} classrooms and ${scheduleCount} timetable slots.`
  );
  await mongoose.disconnect();
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seedClassrooms.js');

if (isDirectRun) {
  seedClassrooms().catch(async (error) => {
    console.error('[seed:classrooms] Failed:', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  });
}
