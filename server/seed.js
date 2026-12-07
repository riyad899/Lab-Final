import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';

dotenv.config();

const sampleUsers = [
  { name: 'Alice Rahman', email: 'alice@example.com', role: 'admin' },
  { name: 'Bob Hasan', email: 'bob@example.com', role: 'user' },
  { name: 'Charlie Karim', email: 'charlie@example.com', role: 'user' },
  { name: 'Diana Akter', email: 'diana@example.com', role: 'user' },
  { name: 'Ethan Chowdhury', email: 'ethan@example.com', role: 'user' },
];

async function seed() {
  try {
    await connectDB();
    await User.deleteMany({});
    const created = await User.insertMany(sampleUsers);
    console.log(`Seeded ${created.length} users:`);
    created.forEach((u) => console.log(`- ${u.name} (${u.email}) [${u.role}]`));
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seed();
