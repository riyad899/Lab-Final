import mongoose from 'mongoose';
import AppError from '../../errorHelpers/appError.js';
import { Class, ClassBooking } from '../../schema/index.js';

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

async function createClass(payload) {
  assertFutureStartTime(payload.start_at);
  return Class.create(payload);
}

async function getAllClasses() {
  const [classes, bookingCounts] = await Promise.all([
    Class.find().sort({ start_at: 1 }),
    ClassBooking.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$class', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(bookingCounts.map((item) => [item._id.toString(), item.count]));
  return classes.map((gymClass) => ({
    ...gymClass.toObject(),
    confirmed_bookings: countMap.get(gymClass._id.toString()) ?? 0,
  }));
}

async function getClassById(id) {
  assertValidObjectId(id);
  const gymClass = await Class.findById(id);
  if (!gymClass) {
    throw new AppError(404, 'Class not found');
  }

  const confirmedBookings = await ClassBooking.countDocuments({
    class: id,
    status: 'confirmed',
  });

  return {
    ...gymClass.toObject(),
    confirmed_bookings: confirmedBookings,
  };
}

async function updateClass(id, payload) {
  assertValidObjectId(id);
  const existingClass = await Class.findById(id);
  if (!existingClass) {
    throw new AppError(404, 'Class not found');
  }

  if (payload.start_at !== undefined) {
    assertFutureStartTime(payload.start_at);
  }

  if (payload.capacity !== undefined) {
    const confirmedBookings = await ClassBooking.countDocuments({
      class: id,
      status: 'confirmed',
    });

    if (payload.capacity < confirmedBookings) {
      throw new AppError(
        400,
        `Class capacity cannot be reduced below the number of confirmed bookings (${confirmedBookings})`
      );
    }
  }

  return Class.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
}

async function deleteClass(id) {
  assertValidObjectId(id);
  const gymClass = await Class.findByIdAndDelete(id);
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
