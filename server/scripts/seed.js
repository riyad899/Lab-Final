import { hashPassword } from '../src/app/lib/auth.js';
import { connectDB, disconnectDB } from '../src/app/lib/db.js';
import { User } from '../src/app/schema/index.js';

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
    const defaultPassword = await hashPassword('123456');

    await User.deleteMany({});
    const created = await User.insertMany(
      sampleUsers.map((user) => ({ ...user, password: defaultPassword }))
    );

    console.log(`Seeded ${created.length} users:`);
    created.forEach((u) => console.log(`- ${u.name} (${u.email}) [${u.role}]`));
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
