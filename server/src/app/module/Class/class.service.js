import mongoose from 'mongoose';
import AppError from '../../errorHelpers/appError.js';
import { ClassBooking, GymClass } from '../../schema/index.js';

const ACTIVE_BOOKING_STATUSES = ['booked', 'confirmed'];

function assertValidObjectId(id, label = 'class ID') {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
}

function assertFutureStartTime(startAt) {
  const date = startAt instanceof Date ? startAt : new Date(startAt);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw new AppError(400, 'Class start time must be in the future');
  }
}

async function attachSeatCounts(classes) {
  if (classes.length === 0) return [];

  const classIds = classes.map((c) => c._id);
  const counts = await ClassBooking.aggregate([
    { $match: { class: { $in: classIds }, status: 'booked' } },
    { $group: { _id: '$class', bookedCount: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c.bookedCount]));

  return classes.map((gymClass) => {
    const obj = gymClass.toObject();
    const bookedCount = countMap.get(gymClass._id.toString()) || 0;
    return {
      ...obj,
      bookedCount,
      confirmed_bookings: bookedCount,
      availableSeats: Math.max(0, obj.capacity - bookedCount),
    };
  });
}

async function createClass(payload) {
  assertFutureStartTime(payload.start_at);
  return GymClass.create(payload);
}

async function getAllClasses() {
  const classes = await Class.find().sort({ start_at: 1 });
  const classes = await GymClass.find().sort({ start_at: 1 });
  return attachSeatCounts(classes);
}

async function getClassById(classId) {
  assertValidObjectId(classId);
  const gymClass = await GymClass.findById(classId);
  if (!gymClass) {
    throw new AppError(404, 'Class not found');
  }

  const [withSeats] = await attachSeatCounts([gymClass]);
  return withSeats;
}

async function updateClass(id, payload) {
  assertValidObjectId(id);
  const existingClass = await GymClass.findById(id);
  if (!existingClass) {
    throw new AppError(404, 'Class not found');
  }

  if (payload.start_at !== undefined) {
    assertFutureStartTime(payload.start_at);
  }

  if (payload.capacity !== undefined) {
    const activeBookings = await ClassBooking.countDocuments({
      class: id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      status: { $in: ['booked', 'confirmed'] },
    });

    if (payload.capacity < activeBookings) {
      throw new AppError(
        400,
        `Class capacity cannot be reduced below the number of confirmed bookings (${activeBookings})`
      );
    }
  }

  return GymClass.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
}

async function deleteClass(id) {
  assertValidObjectId(id);
  const gymClass = await GymClass.findByIdAndDelete(id);
  if (!gymClass) {
    throw new AppError(404, 'Class not found');
  }
  return gymClass;
}

export const ClassService = {
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  deleteClass,
};
