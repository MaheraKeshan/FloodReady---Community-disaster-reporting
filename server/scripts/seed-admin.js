import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import AdminUser from '../src/models/AdminUser.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const passwordHash = process.env.ADMIN_PASSWORD_HASH;

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  throw new Error('Set ADMIN_EMAIL to a valid administrator email address.');
if (!passwordHash || bcrypt.getRounds(passwordHash) < 10)
  throw new Error('Set ADMIN_PASSWORD_HASH to a valid bcrypt hash with at least 10 rounds.');

try {
  await mongoose.connect(process.env.MONGODB_URI);
  await AdminUser.updateOne(
    { email },
    { $set: { passwordHash, role: 'admin', isActive: true } },
    { upsert: true, runValidators: true },
  );
  console.log(`Administrator account ${email} has been added or updated in MongoDB.`);
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
