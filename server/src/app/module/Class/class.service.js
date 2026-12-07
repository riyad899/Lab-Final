import AppError from '../../errorHelpers/appError.js';
import { ClassBooking, GymClass } from '../../schema/index.js';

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
      availableSeats: Math.max(0, obj.capacity - bookedCount),
    };
  });
}

async function getAllClasses() {
  const classes = await GymClass.find().sort({ start_at: 1 });
  return attachSeatCounts(classes);
}

async function getClassById(classId) {
  const gymClass = await GymClass.findById(classId);
  if (!gymClass) {
    throw new AppError(404, 'Class not found');
  }
  const [withSeats] = await attachSeatCounts([gymClass]);
  return withSeats;
}

export const ClassService = {
  getAllClasses,
  getClassById,
};
