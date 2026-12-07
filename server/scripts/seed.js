import { hashPassword } from '../src/app/lib/auth.js';
import { connectDB, disconnectDB } from '../src/app/lib/db.js';
import { ClassBooking, GymClass, Membership, Plan, User } from '../src/app/schema/index.js';

const sampleUsers = [
  { name: 'Alice Rahman', email: 'alice@example.com', role: 'admin' },
  { name: 'Bob Hasan', email: 'bob@example.com', role: 'user' },
  { name: 'Charlie Karim', email: 'charlie@example.com', role: 'user' },
  { name: 'Diana Akter', email: 'diana@example.com', role: 'user' },
  { name: 'Ethan Chowdhury', email: 'ethan@example.com', role: 'user' },
];

const samplePlans = [
  { name: 'Monthly Basic', duration_days: 30, price: 1500 },
  { name: 'Quarterly Pro', duration_days: 90, price: 4000 },
];

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

async function seed() {
  try {
    await connectDB();
    const defaultPassword = await hashPassword('123456');

    await Promise.all([
      ClassBooking.deleteMany({}),
      GymClass.deleteMany({}),
      Membership.deleteMany({}),
      Plan.deleteMany({}),
      User.deleteMany({}),
    ]);

    const users = await User.insertMany(
      sampleUsers.map((user) => ({ ...user, password: defaultPassword }))
    );
    const [alice, bob, charlie, diana] = users;

    const plans = await Plan.insertMany(samplePlans);
    const [monthlyPlan, quarterlyPlan] = plans;

    const now = new Date();
    const memberships = await Membership.insertMany([
      {
        user: bob._id,
        plan: monthlyPlan._id,
        start_date: addDays(now, -2),
        end_date: addDays(now, 28),
      },
      {
        user: charlie._id,
        plan: quarterlyPlan._id,
        start_date: addDays(now, -5),
        end_date: addDays(now, 85),
      },
      {
        user: diana._id,
        plan: monthlyPlan._id,
        start_date: addDays(now, -35),
        end_date: addDays(now, -5),
      },
    ]);

    const tomorrowBase = new Date(Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
      9, 0, 0, 0
    ));

    const classes = await GymClass.insertMany([
      {
        title: 'Morning HIIT',
        trainer: 'Coach Tariq',
        start_at: tomorrowBase,
        capacity: 10,
      },
      {
        title: 'Power Yoga',
        trainer: 'Coach Nadia',
        start_at: addMinutes(tomorrowBase, 120),
        capacity: 10,
      },
      {
        title: 'Evening Spin',
        trainer: 'Coach Rafi',
        start_at: addMinutes(tomorrowBase, 360),
        capacity: 1,
      },
      {
        title: 'Express Core (Soon)',
        trainer: 'Coach Nadia',
        start_at: addMinutes(now, 30),
        capacity: 5,
      },
    ]);

    const bookings = await ClassBooking.insertMany([
      { user: charlie._id, class: classes[2]._id, status: 'booked' },
      { user: bob._id, class: classes[3]._id, status: 'booked' },
    ]);

    console.log(`Seeded ${users.length} users, ${plans.length} plans, ${memberships.length} memberships, ${classes.length} classes, ${bookings.length} bookings.`);
    console.log(`Admin: ${alice.email} | Active members: ${bob.email}, ${charlie.email} | Expired: ${diana.email}`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seed();
