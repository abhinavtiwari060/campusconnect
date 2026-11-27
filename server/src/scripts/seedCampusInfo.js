import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { CampusInfo } from '../models/CampusInfo.js';

export const SAMPLE_CAMPUS_INFO = [
  {
    title: 'University Central Library',
    category: 'Library',
    description:
      'Main university library offering quiet reading halls, textbook circulation, reference archives, and group study rooms.',
    location: 'North Academic Quad, Knowledge Commons Building',
    timings: 'Mon-Sat: 8:00 AM - 10:00 PM | Sun: 9:00 AM - 6:00 PM',
    contactInformation: 'library@campus.edu | Ext. 2104',
    isSample: true,
  },
  {
    title: 'Computer Laboratories & Computing Center',
    category: 'Computer Laboratories',
    description:
      'General-purpose programming labs, high-performance workstations, printing kiosks, and academic software terminals.',
    location: 'Technology Block, 1st & 2nd Floors (Labs CL-101 to CL-206)',
    timings: 'Mon-Sat: 8:00 AM - 8:00 PM',
    contactInformation: 'labs@campus.edu | Ext. 2450',
    isSample: true,
  },
  {
    title: 'Administrative Office & Student ID Desk',
    category: 'Administrative Office',
    description:
      'Central administration for student ID card issuance/replacement, bonafide certificates, enrollment verification, and Lost & Found custody.',
    location: 'Main Administration Building, Ground Floor Counter 1-3',
    timings: 'Mon-Fri: 9:30 AM - 5:00 PM (Lunch 1:00 PM - 2:00 PM)',
    contactInformation: 'admin.office@campus.edu | Ext. 1140',
    isSample: true,
  },
  {
    title: 'Examination Department',
    category: 'Examination Department',
    description:
      'Handles semester exam schedules, hall tickets, grade transcripts, revaluation forms, and seating announcements.',
    location: 'Main Administration Building, 2nd Floor Room 204',
    timings: 'Mon-Fri: 9:30 AM - 5:00 PM',
    contactInformation: 'exams@campus.edu | Ext. 1220',
    isSample: true,
  },
  {
    title: 'Accounts & Fee Department',
    category: 'Accounts Department',
    description:
      'Tuition fee payments, scholarship disbursements, hostel fee receipts, and caution-deposit refunds.',
    location: 'Main Administration Building, 1st Floor Wing B',
    timings: 'Mon-Fri: 9:30 AM - 4:30 PM',
    contactInformation: 'accounts@campus.edu | Ext. 1310',
    isSample: true,
  },
  {
    title: 'IT Support & Network Helpdesk',
    category: 'IT Support',
    description:
      'Technical assistance for campus Wi-Fi/Eduroam setup, institutional email resets, classroom projectors, and AV equipment.',
    location: 'Technology Block, Ground Floor Room G-05',
    timings: 'Mon-Sat: 8:30 AM - 6:30 PM',
    contactInformation: 'itsupport@campus.edu | Ext. 3300',
    isSample: true,
  },
  {
    title: 'Campus Maintenance & Facilities Department',
    category: 'Maintenance Department',
    description:
      'Handles electrical repairs, plumbing leaks, classroom furniture, HVAC issues, and campus sanitation requests logged via CampusConnect AI.',
    location: 'Facilities Yard, Behind Academic Block B',
    timings: 'Mon-Sat: 8:00 AM - 6:00 PM (Emergency Electrical/Plumbing 24/7)',
    contactInformation: 'maintenance@campus.edu | Ext. 3500',
    isSample: true,
  },
  {
    title: 'General Campus Facilities (Health, Cafeteria & Sports)',
    category: 'General Facilities',
    description:
      'Includes the Campus Medical Center (24/7 first-aid on-call), Main Cafeteria, Student Activity Center, and Outdoor Sports Complex.',
    location: 'Central Campus Spine (Medical Center near Hostel Block A)',
    timings: 'Cafeteria: 7:30 AM - 9:30 PM | Sports: 6:00 AM - 9:00 PM | Medical: 24/7 Emergency',
    contactInformation: 'campusservices@campus.edu | Medical Ext. 1088',
    isSample: true,
  },
];

async function seedCampusInfo() {
  if (!env.mongodbUri) {
    console.error('[seed:campus-info] MONGODB_URI must be configured in server/.env.');
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  for (const entry of SAMPLE_CAMPUS_INFO) {
    await CampusInfo.findOneAndUpdate(
      { title: entry.title },
      { $set: entry },
      { upsert: true, new: true }
    );
  }

  console.log(`[seed:campus-info] Upserted ${SAMPLE_CAMPUS_INFO.length} sample campus info entries.`);
  await mongoose.disconnect();
}

const isDirectRun =
  process.argv[1] && process.argv[1].endsWith('seedCampusInfo.js');

if (isDirectRun) {
  seedCampusInfo().catch(async (error) => {
    console.error('[seed:campus-info] Failed:', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  });
}
