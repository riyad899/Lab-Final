import assert from 'node:assert/strict';
import http from 'node:http';
import { afterEach, describe, it, mock } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app/app.js';
import { ClassService } from '../src/app/module/Class/class.service.js';
import { createClassSchema, updateClassSchema } from '../src/app/module/Class/class.validation.js';
import {
  addUtcDays,
  calculateMembershipDates,
  MembershipService,
  startOfUtcDay,
} from '../src/app/module/Membership/membership.service.js';
import { buyMembershipSchema } from '../src/app/module/Membership/membership.validation.js';
import { createPlanSchema, updatePlanSchema } from '../src/app/module/Plan/plan.validation.js';
import { Class, ClassBooking, Membership, Plan, User } from '../src/app/schema/index.js';
import { createToken } from '../src/app/utils/tokenHelper.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

afterEach(() => {
  mock.restoreAll();
});

describe('F3: Plan validation and schema', () => {
  it('accepts valid plan (duration 7 to 365, price > 0)', async () => {
    const parsed = await createPlanSchema.parseAsync({
      body: { name: 'Monthly Pro', duration_days: 30, price: 49.99 },
    });
    assert.equal(parsed.body.name, 'Monthly Pro');
    assert.equal(parsed.body.duration_days, 30);
    assert.equal(parsed.body.price, 49.99);

    const minPlan = await createPlanSchema.parseAsync({
      body: { name: 'Weekly', duration_days: 7, price: 0.01 },
    });
    assert.equal(minPlan.body.duration_days, 7);

    const maxPlan = await createPlanSchema.parseAsync({
      body: { name: 'Annual', duration_days: 365, price: 500 },
    });
    assert.equal(maxPlan.body.duration_days, 365);
  });

  it('rejects plan duration outside 7..365 or non-integer', async () => {
    await assert.rejects(() =>
      createPlanSchema.parseAsync({
        body: { name: 'Too Short', duration_days: 6, price: 20 },
      })
    );
    await assert.rejects(() =>
      createPlanSchema.parseAsync({
        body: { name: 'Too Long', duration_days: 366, price: 20 },
      })
    );
    await assert.rejects(() =>
      createPlanSchema.parseAsync({
        body: { name: 'Float Days', duration_days: 10.5, price: 20 },
      })
    );
  });

  it('rejects plan price <= 0', async () => {
    await assert.rejects(() =>
      createPlanSchema.parseAsync({
        body: { name: 'Free', duration_days: 30, price: 0 },
      })
    );
    await assert.rejects(() =>
      createPlanSchema.parseAsync({
        body: { name: 'Negative', duration_days: 30, price: -10 },
      })
    );
  });

  it('rejects empty update body', async () => {
    await assert.rejects(() => updatePlanSchema.parseAsync({ body: {} }));
  });

  it('enforces Plan mongoose schema validation', async () => {
    const badPlan = new Plan({ name: 'Bad', duration_days: 5, price: 0 });
    await assert.rejects(
      () => badPlan.validate(),
      (err) => Boolean(err.errors?.duration_days && err.errors?.price)
    );
  });
});

describe('F3: Class validation, schema, and confirmed bookings capacity rule', () => {
  it('accepts future start_at and capacity 1..5', async () => {
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const parsed = await createClassSchema.parseAsync({
      body: {
        title: 'HIIT Blast',
        trainer: 'Coach Rahim',
        start_at: future,
        capacity: 5,
      },
    });
    assert.equal(parsed.body.title, 'HIIT Blast');
    assert.equal(parsed.body.capacity, 5);
    assert.ok(parsed.body.start_at instanceof Date);
  });

  it('rejects past start_at and capacity outside 1..5', async () => {
    const past = new Date(Date.now() - 60 * 1000).toISOString();
    await assert.rejects(() =>
      createClassSchema.parseAsync({
        body: {
          title: 'Old Class',
          trainer: 'Coach',
          start_at: past,
          capacity: 3,
        },
      })
    );

    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await assert.rejects(() =>
      createClassSchema.parseAsync({
        body: {
          title: 'Zero Cap',
          trainer: 'Coach',
          start_at: future,
          capacity: 0,
        },
      })
    );
    await assert.rejects(() =>
      createClassSchema.parseAsync({
        body: {
          title: 'Over Cap',
          trainer: 'Coach',
          start_at: future,
          capacity: 6,
        },
      })
    );
  });

  it('rejects empty class update body', async () => {
    await assert.rejects(() => updateClassSchema.parseAsync({ body: {} }));
  });

  it('prevents reducing class capacity below confirmed bookings count', async () => {
    const classId = new mongoose.Types.ObjectId().toString();

    mock.method(Class, 'findById', async () => ({
      _id: classId,
      title: 'Yoga',
      trainer: 'Maya',
      start_at: new Date(Date.now() + 86400000),
      capacity: 5,
    }));
    mock.method(ClassBooking, 'countDocuments', async (filter) => {
      assert.equal(filter.class, classId);
      assert.deepEqual(filter.status, { $in: ['booked', 'confirmed'] });
      return 3;
    });
    const updateMock = mock.method(Class, 'findByIdAndUpdate', async (id, payload) => ({
      _id: id,
      ...payload,
    }));

    await assert.rejects(
      () => ClassService.updateClass(classId, { capacity: 2 }),
      (err) => err.statusCode === 400 && /confirmed bookings \(3\)/i.test(err.message)
    );
    assert.equal(updateMock.mock.callCount(), 0);

    const equalCap = await ClassService.updateClass(classId, { capacity: 3 });
    assert.equal(equalCap.capacity, 3);
    assert.equal(updateMock.mock.callCount(), 1);
  });

  it('rejects updating class start_at to the past', async () => {
    const classId = new mongoose.Types.ObjectId().toString();
    mock.method(Class, 'findById', async () => ({
      _id: classId,
      title: 'Spin',
      trainer: 'Alex',
      start_at: new Date(Date.now() + 86400000),
      capacity: 4,
    }));

    await assert.rejects(
      () => ClassService.updateClass(classId, { start_at: new Date(Date.now() - 1000) }),
      (err) => err.statusCode === 400 && /future/i.test(err.message)
    );
  });
});

describe('F4: Membership purchase date calculation and overlap prevention', () => {
  it('validates buyMembershipSchema with planId or plan', async () => {
    const id = new mongoose.Types.ObjectId().toString();
    const withPlanId = await buyMembershipSchema.parseAsync({ body: { planId: id } });
    assert.equal(withPlanId.body.planId, id);

    const withPlan = await buyMembershipSchema.parseAsync({ body: { plan: id } });
    assert.equal(withPlan.body.plan, id);

    await assert.rejects(() => buyMembershipSchema.parseAsync({ body: {} }));
  });

  it('starts today when user has no active membership and sets end_date = start_date + duration', () => {
    const today = new Date('2026-12-07T14:30:00.000Z');
    const { start_date, end_date } = calculateMembershipDates({
      durationDays: 30,
      latestEndDate: null,
      referenceDate: today,
    });

    assert.equal(start_date.toISOString(), '2026-12-07T00:00:00.000Z');
    assert.equal(end_date.toISOString(), '2027-01-06T00:00:00.000Z');
  });

  it('starts today when previous membership already expired before today', () => {
    const today = new Date('2026-12-07T10:00:00.000Z');
    const expiredEnd = new Date('2026-12-06T00:00:00.000Z');
    const { start_date, end_date } = calculateMembershipDates({
      durationDays: 14,
      latestEndDate: expiredEnd,
      referenceDate: today,
    });

    assert.equal(start_date.toISOString(), '2026-12-07T00:00:00.000Z');
    assert.equal(end_date.toISOString(), '2026-12-21T00:00:00.000Z');
  });

  it('starts the day after current membership ends when user has an active membership (no overlap)', () => {
    const today = new Date('2026-12-07T08:00:00.000Z');
    const currentEnd = new Date('2027-01-06T00:00:00.000Z');
    const { start_date, end_date } = calculateMembershipDates({
      durationDays: 30,
      latestEndDate: currentEnd,
      referenceDate: today,
    });

    assert.equal(start_date.toISOString(), '2027-01-07T00:00:00.000Z');
    assert.equal(end_date.toISOString(), '2027-02-06T00:00:00.000Z');
    assert.ok(start_date.getTime() > currentEnd.getTime());
  });

  it('starts tomorrow when current membership ends today (no overlap)', () => {
    const today = new Date('2026-12-07T20:00:00.000Z');
    const currentEnd = new Date('2026-12-07T00:00:00.000Z');
    const { start_date, end_date } = calculateMembershipDates({
      durationDays: 7,
      latestEndDate: currentEnd,
      referenceDate: today,
    });

    assert.equal(start_date.toISOString(), '2026-12-08T00:00:00.000Z');
    assert.equal(end_date.toISOString(), '2026-12-15T00:00:00.000Z');
  });

  it('chains MembershipService.buyMembership cleanly after latest active/queued membership', async () => {
    const userId = new mongoose.Types.ObjectId();
    const planId = new mongoose.Types.ObjectId();
    const today = startOfUtcDay(new Date());
    const activeEnd = addUtcDays(today, 10);

    mock.method(Plan, 'findById', async () => ({
      _id: planId,
      name: '30 Day Plan',
      duration_days: 30,
      price: 50,
    }));

    mock.method(Membership, 'findOne', () => ({
      sort: async () => ({
        _id: new mongoose.Types.ObjectId(),
        user: userId,
        plan: planId,
        start_date: today,
        end_date: activeEnd,
      }),
    }));

    let createdDoc = null;
    mock.method(Membership, 'create', async (doc) => {
      createdDoc = { _id: new mongoose.Types.ObjectId(), ...doc };
      return createdDoc;
    });

    mock.method(Membership, 'findById', () => ({
      populate: async () => createdDoc,
    }));

    const result = await MembershipService.buyMembership(
      { _id: userId, isBlocked: false },
      { planId: planId.toString() }
    );

    const expectedStart = addUtcDays(activeEnd, 1);
    const expectedEnd = addUtcDays(expectedStart, 30);
    assert.equal(result.start_date.toISOString(), expectedStart.toISOString());
    assert.equal(result.end_date.toISOString(), expectedEnd.toISOString());
  });
});

describe('HTTP route authorization and validation integration', () => {
  it('blocks unauthenticated and non-admin users from admin F3 routes and validates F4 auth', async () => {
    const memberId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();
    const memberToken = createToken({ userId: memberId.toString(), role: 'user' });
    const adminToken = createToken({ userId: adminId.toString(), role: 'admin' });

    mock.method(User, 'findById', (id) => ({
      select: async () => {
        if (id === memberId.toString()) {
          return { _id: memberId, role: 'user', isBlocked: false };
        }
        if (id === adminId.toString()) {
          return { _id: adminId, role: 'admin', isBlocked: false };
        }
        return null;
      },
    }));

    const { server, baseUrl } = await startTestServer();
    try {
      // Unauthenticated POST /api/plans -> 401
      const unauthRes = await fetch(`${baseUrl}/api/plans`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test', duration_days: 30, price: 25 }),
      });
      assert.equal(unauthRes.status, 401);

      // Member (role: 'user') POST /api/plans -> 403
      const forbiddenPlanRes = await fetch(`${baseUrl}/api/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({ name: 'Test', duration_days: 30, price: 25 }),
      });
      assert.equal(forbiddenPlanRes.status, 403);

      // Member (role: 'user') POST /api/classes -> 403
      const forbiddenClassRes = await fetch(`${baseUrl}/api/classes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({
          title: 'Box',
          trainer: 'Ali',
          start_at: new Date(Date.now() + 86400000).toISOString(),
          capacity: 3,
        }),
      });
      assert.equal(forbiddenClassRes.status, 403);

      // Admin POST /api/plans with invalid duration -> 400
      const invalidPlanRes = await fetch(`${baseUrl}/api/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name: 'Invalid', duration_days: 3, price: 25 }),
      });
      assert.equal(invalidPlanRes.status, 400);

      // Admin POST /api/plans valid -> 201
      mock.method(Plan, 'create', async (doc) => ({
        _id: new mongoose.Types.ObjectId(),
        ...doc,
      }));
      const validPlanRes = await fetch(`${baseUrl}/api/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name: 'Standard', duration_days: 30, price: 40 }),
      });
      assert.equal(validPlanRes.status, 201);
      const validPlanJson = await validPlanRes.json();
      assert.equal(validPlanJson.success, true);
      assert.equal(validPlanJson.data.duration_days, 30);

      // Unauthenticated POST /api/memberships -> 401
      const unauthMemberRes = await fetch(`${baseUrl}/api/memberships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: new mongoose.Types.ObjectId().toString() }),
      });
      assert.equal(unauthMemberRes.status, 401);

      // Admin PATCH /api/classes/:id below confirmed bookings -> 400
      const classId = new mongoose.Types.ObjectId();
      mock.method(Class, 'findById', async () => ({
        _id: classId,
        title: 'Pilates',
        trainer: 'Sara',
        start_at: new Date(Date.now() + 86400000),
        capacity: 4,
      }));
      mock.method(ClassBooking, 'countDocuments', async () => 3);

      const reduceCapRes = await fetch(`${baseUrl}/api/classes/${classId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ capacity: 2 }),
      });
      assert.equal(reduceCapRes.status, 400);

      // Member POST /api/memberships -> 201 with non-overlapping dates
      const planId = new mongoose.Types.ObjectId();
      const today = startOfUtcDay(new Date());
      const currentEnd = addUtcDays(today, 5);
      mock.method(Plan, 'findById', async () => ({
        _id: planId,
        name: 'Weekly',
        duration_days: 7,
        price: 15,
      }));
      mock.method(Membership, 'findOne', () => ({
        sort: async () => ({
          _id: new mongoose.Types.ObjectId(),
          user: memberId,
          plan: planId,
          start_date: today,
          end_date: currentEnd,
        }),
      }));
      let savedMembership = null;
      mock.method(Membership, 'create', async (doc) => {
        savedMembership = { _id: new mongoose.Types.ObjectId(), ...doc };
        return savedMembership;
      });
      mock.method(Membership, 'findById', () => ({
        populate: async () => savedMembership,
      }));

      const buyRes = await fetch(`${baseUrl}/api/memberships`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${memberToken}`,
        },
        body: JSON.stringify({ planId: planId.toString() }),
      });
      assert.equal(buyRes.status, 201);
      const buyJson = await buyRes.json();
      assert.equal(buyJson.success, true);
      assert.equal(buyJson.data.start_date, addUtcDays(currentEnd, 1).toISOString());
      assert.equal(buyJson.data.end_date, addUtcDays(currentEnd, 8).toISOString());
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
