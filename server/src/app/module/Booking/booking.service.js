import AppError from '../../errorHelpers/appError.js';
import { ClassBooking, GymClass, Membership } from '../../schema/index.js';

const ONE_HOUR_MS = 60 * 60 * 1000;
const MAX_BOOKINGS_PER_DAY = 2;

function getUTCDayRange(date) {
  const d = new Date(date);
  const dayStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const dayEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
  return { dayStart, dayEnd };
}

/**
 * F5: Book a fitness class for a member.
 * Enforces: active membership covering the class date, no duplicate active booking,
 * available class capacity, and at most 2 booked classes per day.
 */
async function bookClass(userId, classId) {
  const gymClass = await GymClass.findById(classId);
  if (!gymClass) {
    throw new AppError(404, 'Class not found');
  }

  const { dayStart, dayEnd } = getUTCDayRange(gymClass.start_at);

  const activeMembership = await Membership.findOne({
    user: userId,
    start_date: { $lte: dayEnd },
    end_date: { $gte: dayStart },
  });

  if (!activeMembership) {
    throw new AppError(403, 'Active membership covering the class date is required to book');
  }

  const existingBooking = await ClassBooking.findOne({
    user: userId,
    class: classId,
    status: 'booked',
  });

  if (existingBooking) {
    throw new AppError(409, 'You have already booked this class');
  }

  const bookedCount = await ClassBooking.countDocuments({
    class: classId,
    status: 'booked',
  });

  if (bookedCount >= gymClass.capacity) {
    throw new AppError(409, 'Class is full');
  }

  const sameDayClassIds = await GymClass.find({
    start_at: { $gte: dayStart, $lte: dayEnd },
  }).distinct('_id');

  const dailyBookingCount = await ClassBooking.countDocuments({
    user: userId,
    class: { $in: sameDayClassIds },
    status: 'booked',
  });

  if (dailyBookingCount >= MAX_BOOKINGS_PER_DAY) {
    throw new AppError(400, 'Daily booking limit reached: at most 2 classes per day');
  }

  const booking = await ClassBooking.create({
    user: userId,
    class: classId,
    status: 'booked',
  });

  return booking.populate('class');
}

/**
 * F6: Cancel a member's class booking.
 * Allowed only if the class starts in more than 1 hour; frees the seat for others.
 */
async function cancelBooking(userId, bookingId) {
  const booking = await ClassBooking.findById(bookingId).populate('class');
  if (!booking) {
    throw new AppError(404, 'Booking not found');
  }

  if (booking.user.toString() !== userId.toString()) {
    throw new AppError(403, 'You can only cancel your own booking');
  }

  if (booking.status === 'cancelled') {
    throw new AppError(400, 'Booking is already cancelled');
  }

  if (!booking.class) {
    throw new AppError(404, 'Associated class not found');
  }

  const msUntilStart = new Date(booking.class.start_at).getTime() - Date.now();
  if (msUntilStart <= ONE_HOUR_MS) {
    throw new AppError(400, 'Cannot cancel booking: class starts in 1 hour or less');
  }

  booking.status = 'cancelled';
  await booking.save();

  return booking;
}

async function getMyBookings(userId, query = {}) {
  const filter = { user: userId };
  if (query.status) {
    filter.status = query.status;
  }

  return ClassBooking.find(filter)
    .populate('class')
    .sort({ createdAt: -1 });
}

export const BookingService = {
  bookClass,
  cancelBooking,
  getMyBookings,
};
