import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { afterEach, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app/app.js';
import { envVars } from '../src/app/config/env.js';
import { ClassBooking, GymClass, Membership, User } from '../src/app/schema/index.js';
import { createToken } from '../src/app/utils/tokenHelper.js';

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function makeId() {
  return new mongoose.Types.ObjectId();
}

function makeDoc(data) {
  return {
    ...data,
    toObject() {
      return { ...this };
    },
    async populate() {
      return this;
    },
    async save() {
      return this;
    },
  };
}

describe('F5 & F6: Gym Class Booking & Cancellation API', () => {
  let usersStore = [];
  let membershipsStore = [];
  let classesStore = [];
  let bookingsStore = [];

  const originals = {
    userFindById: User.findById,
    classFind: GymClass.find,
    classFindById: GymClass.findById,
    membershipFindOne: Membership.findOne,
    bookingFind: ClassBooking.find,
    bookingFindById: ClassBooking.findById,
    bookingFindOne: ClassBooking.findOne,
    bookingCountDocuments: ClassBooking.countDocuments,
    bookingCreate: ClassBooking.create,
    bookingAggregate: ClassBooking.aggregate,
  };

  function installInMemoryStubs() {
    User.findById = (id) => ({
      select() {
        const found = usersStore.find((u) => u._id.toString() === id.toString()) || null;
        return Promise.resolve(found);
      },
    });

    GymClass.find = (filter = {}) => {
      const matches = classesStore.filter((c) => {
        if (filter.start_at) {
          const t = new Date(c.start_at).getTime();
          if (filter.start_at.$gte && t < filter.start_at.$gte.getTime()) return false;
          if (filter.start_at.$lte && t > filter.start_at.$lte.getTime()) return false;
        }
        return true;
      });
      return {
        sort() {
          return Promise.resolve([...matches].sort((a, b) => a.start_at - b.start_at));
        },
        distinct(field) {
          return Promise.resolve(matches.map((m) => m[field]));
        },
      };
    };

    GymClass.findById = (id) => {
      const found = classesStore.find((c) => c._id.toString() === id.toString()) || null;
      return Promise.resolve(found);
    };

    Membership.findOne = (filter = {}) => {
      const found =
        membershipsStore.find((m) => {
          if (filter.user && m.user.toString() !== filter.user.toString()) return false;
          if (filter.start_date?.$lte && m.start_date > filter.start_date.$lte) return false;
          if (filter.end_date?.$gte && m.end_date < filter.end_date.$gte) return false;
          return true;
        }) || null;
      return Promise.resolve(found);
    };

    const matchBooking = (b, filter) => {
      if (filter.user && b.user.toString() !== filter.user.toString()) return false;
      if (filter.status && b.status !== filter.status) return false;
      if (filter.class) {
        if (filter.class.$in) {
          const ids = filter.class.$in.map((id) => id.toString());
          if (!ids.includes(b.class.toString())) return false;
        } else if (b.class.toString() !== filter.class.toString()) {
          return false;
        }
      }
      return true;
    };

    ClassBooking.find = (filter = {}) => ({
      populate() {
        return {
          sort() {
            const matched = bookingsStore
              .filter((b) => matchBooking(b, filter))
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((b) => ({
                ...b,
                class: classesStore.find((c) => c._id.toString() === b.class.toString()) || null,
              }));
            return Promise.resolve(matched);
          },
        };
      },
    });

    ClassBooking.findById = (id) => ({
      populate() {
        const found = bookingsStore.find((b) => b._id.toString() === id.toString());
        if (!found) return Promise.resolve(null);
        const classObj = classesStore.find((c) => c._id.toString() === found.class.toString()) || null;
        return Promise.resolve({
          ...found,
          class: classObj,
          async save() {
            found.status = this.status;
            return this;
          },
        });
      },
    });

    ClassBooking.findOne = (filter = {}) => {
      const found = bookingsStore.find((b) => matchBooking(b, filter)) || null;
      return Promise.resolve(found);
    };

    ClassBooking.countDocuments = (filter = {}) => {
      const count = bookingsStore.filter((b) => matchBooking(b, filter)).length;
      return Promise.resolve(count);
    };

    ClassBooking.create = async (payload) => {
      const created = makeDoc({
        _id: makeId(),
        user: new mongoose.Types.ObjectId(payload.user),
        class: new mongoose.Types.ObjectId(payload.class),
        status: payload.status || 'booked',
        createdAt: new Date(),
      });
      bookingsStore.push(created);
      return {
        ...created,
        async populate() {
          return {
            ...created,
            class: classesStore.find((c) => c._id.toString() === created.class.toString()) || null,
          };
        },
      };
    };

    ClassBooking.aggregate = async (pipeline) => {
      const matchStage = pipeline.find((s) => s.$match)?.$match || {};
      const ids = (matchStage.class?.$in || []).map((id) => id.toString());
      const grouped = new Map();
      for (const b of bookingsStore) {
        if (b.status === matchStage.status && ids.includes(b.class.toString())) {
          const key = b.class.toString();
          grouped.set(key, (grouped.get(key) || 0) + 1);
        }
      }
      return Array.from(grouped.entries()).map(([id, bookedCount]) => ({
        _id: id,
        bookedCount,
      }));
    };
  }

  function restoreOriginals() {
    User.findById = originals.userFindById;
    GymClass.find = originals.classFind;
    GymClass.findById = originals.classFindById;
    Membership.findOne = originals.membershipFindOne;
    ClassBooking.find = originals.bookingFind;
    ClassBooking.findById = originals.bookingFindById;
    ClassBooking.findOne = originals.bookingFindOne;
    ClassBooking.countDocuments = originals.bookingCountDocuments;
    ClassBooking.create = originals.bookingCreate;
    ClassBooking.aggregate = originals.bookingAggregate;
  }

  let bob;
  let charlie;
  let diana;
  let bobToken;
  let charlieToken;
  let dianaToken;

  let futureClass1;
  let futureClass2;
  let futureClass3SameDay;
  let futureClassNextDay;
  let fullCapacityOneClass;
  let startingSoonClass;
  let boundaryEndDateClass;

  beforeEach(() => {
    installInMemoryStubs();
    const now = new Date();
    const tomorrow = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 2, 10, 0, 0, 0));
    const dayAfterTomorrow = new Date(tomorrow.getTime() + ONE_DAY_MS);
    const planId = makeId();

    bob = { _id: makeId(), name: 'Bob', email: 'bob@example.com', role: 'user' };
    charlie = { _id: makeId(), name: 'Charlie', email: 'charlie@example.com', role: 'user' };
    diana = { _id: makeId(), name: 'Diana', email: 'diana@example.com', role: 'user' };
    usersStore = [bob, charlie, diana];

    bobToken = createToken({ userId: bob._id.toString(), role: 'user' }, envVars.JWT_ACCESS_SECRET, '1h');
    charlieToken = createToken({ userId: charlie._id.toString(), role: 'user' }, envVars.JWT_ACCESS_SECRET, '1h');
    dianaToken = createToken({ userId: diana._id.toString(), role: 'user' }, envVars.JWT_ACCESS_SECRET, '1h');

    // Bob has membership covering tomorrow through dayAfterTomorrow + 10 days
    // Charlie has membership ending at midnight UTC on dayAfterTomorrow + 5 days
    const bobEndDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 10, 0, 0, 0, 0));
    membershipsStore = [
      {
        _id: makeId(),
        user: bob._id,
        plan: planId,
        start_date: new Date(now.getTime() - ONE_DAY_MS),
        end_date: bobEndDate,
      },
      {
        _id: makeId(),
        user: charlie._id,
        plan: planId,
        start_date: new Date(now.getTime() - ONE_DAY_MS),
        end_date: new Date(now.getTime() + 10 * ONE_DAY_MS),
      },
      {
        _id: makeId(),
        user: diana._id,
        plan: planId,
        start_date: new Date(now.getTime() - 30 * ONE_DAY_MS),
        end_date: new Date(now.getTime() - 2 * ONE_DAY_MS), // expired
      },
    ];

    futureClass1 = makeDoc({ _id: makeId(), title: 'HIIT', trainer: 'T1', start_at: tomorrow, capacity: 5 });
    futureClass2 = makeDoc({ _id: makeId(), title: 'Yoga', trainer: 'T2', start_at: new Date(tomorrow.getTime() + 2 * ONE_HOUR_MS), capacity: 5 });
    futureClass3SameDay = makeDoc({ _id: makeId(), title: 'Spin', trainer: 'T3', start_at: new Date(tomorrow.getTime() + 4 * ONE_HOUR_MS), capacity: 5 });
    futureClassNextDay = makeDoc({ _id: makeId(), title: 'Boxing', trainer: 'T4', start_at: dayAfterTomorrow, capacity: 5 });
    fullCapacityOneClass = makeDoc({ _id: makeId(), title: 'VIP Core', trainer: 'T5', start_at: new Date(dayAfterTomorrow.getTime() + 2 * ONE_HOUR_MS), capacity: 1 });
    startingSoonClass = makeDoc({ _id: makeId(), title: 'Soon Class', trainer: 'T6', start_at: new Date(now.getTime() + 45 * 60 * 1000), capacity: 5 });
    boundaryEndDateClass = makeDoc({
      _id: makeId(),
      title: 'Boundary End Day Class',
      trainer: 'T7',
      start_at: new Date(bobEndDate.getTime() + 16 * ONE_HOUR_MS),
      capacity: 5,
    });

    classesStore = [
      futureClass1,
      futureClass2,
      futureClass3SameDay,
      futureClassNextDay,
      fullCapacityOneClass,
      startingSoonClass,
      boundaryEndDateClass,
    ];
    bookingsStore = [];
  });

  afterEach(() => {
    restoreOriginals();
  });

  async function api(method, path, token, body) {
    return new Promise((resolve, reject) => {
      const socket = new PassThrough();
      socket.remoteAddress = '127.0.0.1';

      const payload = body ? Buffer.from(JSON.stringify(body)) : null;
      const req = new http.IncomingMessage(socket);
      req.method = method;
      req.url = path;
      req.headers = {
        host: 'localhost',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(payload
          ? {
              'content-type': 'application/json',
              'content-length': String(payload.length),
            }
          : {}),
      };

      const res = new http.ServerResponse(req);
      const chunks = [];
      res.write = (chunk) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        return true;
      };
      res.end = (chunk) => {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        res.finished = true;
        EventEmitter.prototype.emit.call(res, 'finish');
        const raw = Buffer.concat(chunks).toString('utf8');
        try {
          resolve({ status: res.statusCode, json: raw ? JSON.parse(raw) : null });
        } catch (err) {
          reject(err);
        }
      };

      app(req, res);
      if (payload) req.push(payload);
      req.push(null);
    });
  }

  it('F5: rejects unauthenticated requests and invalid IDs', async () => {
    const unauth = await api('POST', '/api/v1/bookings', null, { classId: futureClass1._id.toString() });
    assert.equal(unauth.status, 401);

    const badId = await api('POST', '/api/v1/bookings', bobToken, { classId: 'not-an-object-id' });
    assert.equal(badId.status, 400);
  });

  it('F5: rejects booking when membership does not cover the class date and allows on end_date calendar day', async () => {
    const expiredRes = await api('POST', '/api/v1/bookings', dianaToken, { classId: futureClass1._id.toString() });
    assert.equal(expiredRes.status, 403);
    assert.match(expiredRes.json.message, /membership/i);

    const boundaryRes = await api('POST', '/api/v1/bookings', bobToken, { classId: boundaryEndDateClass._id.toString() });
    assert.equal(boundaryRes.status, 201);
    assert.equal(boundaryRes.json.data.status, 'booked');
  });

  it('F5: rejects duplicate active booking for the same class', async () => {
    const first = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClass1._id.toString() });
    assert.equal(first.status, 201);

    const dup = await api('POST', `/api/v1/classes/${futureClass1._id}/book`, bobToken);
    assert.equal(dup.status, 409);
    assert.match(dup.json.message, /already booked/i);
  });

  it('F5: rejects booking when class is full', async () => {
    const charlieBook = await api('POST', '/api/v1/bookings', charlieToken, { classId: fullCapacityOneClass._id.toString() });
    assert.equal(charlieBook.status, 201);

    const bobBook = await api('POST', '/api/v1/bookings', bobToken, { classId: fullCapacityOneClass._id.toString() });
    assert.equal(bobBook.status, 409);
    assert.match(bobBook.json.message, /full/i);
  });

  it('F5: enforces at most 2 classes per day, allows other days, and frees daily quota on cancel', async () => {
    const b1 = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClass1._id.toString() });
    const b2 = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClass2._id.toString() });
    assert.equal(b1.status, 201);
    assert.equal(b2.status, 201);

    // 3rd booking on same day rejected
    const b3 = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClass3SameDay._id.toString() });
    assert.equal(b3.status, 400);
    assert.match(b3.json.message, /2 classes per day/i);

    // Booking on a different day succeeds
    const otherDay = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClassNextDay._id.toString() });
    assert.equal(otherDay.status, 201);

    // Cancelling one of the same-day bookings allows booking the 3rd class
    const cancelRes = await api('PATCH', `/api/v1/bookings/${b1.json.data._id}/cancel`, bobToken);
    assert.equal(cancelRes.status, 200);

    const b3Retry = await api('POST', '/api/v1/bookings', bobToken, { classId: futureClass3SameDay._id.toString() });
    assert.equal(b3Retry.status, 201);
  });

  it('F6: rejects cancellation if class starts in 1 hour or less, or belongs to someone else', async () => {
    const bookSoon = await api('POST', '/api/v1/bookings', bobToken, { classId: startingSoonClass._id.toString() });
    assert.equal(bookSoon.status, 201);
    const bookingId = bookSoon.json.data._id;

    // Another member cannot cancel Bob's booking
    const otherUserCancel = await api('PATCH', `/api/v1/bookings/${bookingId}/cancel`, charlieToken);
    assert.equal(otherUserCancel.status, 403);

    // Within 1 hour -> rejected
    const tooLateCancel = await api('PATCH', `/api/v1/bookings/${bookingId}/cancel`, bobToken);
    assert.equal(tooLateCancel.status, 400);
    assert.match(tooLateCancel.json.message, /1 hour/i);
  });

  it('F6: cancels booking when class starts in > 1 hour and frees seat for another member', async () => {
    const charlieBook = await api('POST', '/api/v1/bookings', charlieToken, { classId: fullCapacityOneClass._id.toString() });
    assert.equal(charlieBook.status, 201);
    const bookingId = charlieBook.json.data._id;

    // Verify class shows 0 available seats
    const classBefore = await api('GET', `/api/v1/classes/${fullCapacityOneClass._id}`);
    assert.equal(classBefore.status, 200);
    assert.equal(classBefore.json.data.availableSeats, 0);

    // Charlie cancels (> 1 hour before class)
    const cancelRes = await api('PATCH', `/api/v1/bookings/${bookingId}/cancel`, charlieToken);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.data.status, 'cancelled');

    // Double cancellation is rejected
    const secondCancel = await api('PATCH', `/api/v1/bookings/${bookingId}/cancel`, charlieToken);
    assert.equal(secondCancel.status, 400);

    // Seat is now free again
    const classAfter = await api('GET', `/api/v1/classes/${fullCapacityOneClass._id}`);
    assert.equal(classAfter.json.data.availableSeats, 1);

    // Bob can now book the freed seat
    const bobBook = await api('POST', '/api/v1/bookings', bobToken, { classId: fullCapacityOneClass._id.toString() });
    assert.equal(bobBook.status, 201);

    // List all classes includes computed seat availability
    const allClasses = await api('GET', '/api/v1/classes');
    assert.equal(allClasses.status, 200);
    assert.equal(allClasses.json.data.length, classesStore.length);

    // DELETE alias also cancels a booking (> 1h)
    const bobCancel = await api('DELETE', `/api/v1/bookings/${bobBook.json.data._id}`, bobToken);
    assert.equal(bobCancel.status, 200);
    assert.equal(bobCancel.json.data.status, 'cancelled');

    // My bookings filter works
    const charlieCancelled = await api('GET', '/api/v1/bookings/my?status=cancelled', charlieToken);
    assert.equal(charlieCancelled.status, 200);
    assert.equal(charlieCancelled.json.data.length, 1);
  });
});
