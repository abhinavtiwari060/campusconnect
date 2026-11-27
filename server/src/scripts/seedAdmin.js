import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const department = (process.env.ADMIN_DEPARTMENT || 'Campus Operations').trim();

  if (!env.mongodbUri) {
    console.error('[seed:admin] MONGODB_URI must be configured in server/.env.');
    process.exit(1);
  }

  if (!name || !EMAIL_REGEX.test(email) || password.length < 10) {
    console.error(
      '[seed:admin] Missing or weak admin credentials. Set ADMIN_NAME, valid ADMIN_EMAIL, and ADMIN_PASSWORD (min 10 chars) in environment or server/.env.'
    );
    process.exit(1);
  }

  await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });

  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    existing.department = department;
    await existing.save();
    console.log(`[seed:admin] Updated existing administrator account for ${email}.`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      department,
    });
    console.log(`[seed:admin] Created administrator account for ${email}.`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  console.error('[seed:admin] Failed:', error.message);
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  process.exit(1);
});
