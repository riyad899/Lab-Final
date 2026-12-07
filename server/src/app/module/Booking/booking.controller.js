import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { BookingService } from './booking.service.js';

const bookClass = catchAsync(async (req, res) => {
  const classId = req.params.classId || req.body.classId;
  const booking = await BookingService.bookClass(req.user._id, classId);

  sendResponse(res, {
    statusCode: 201,
    message: 'Class booked successfully',
    data: booking,
  });
});

const cancelBooking = catchAsync(async (req, res) => {
  const booking = await BookingService.cancelBooking(req.user._id, req.params.bookingId);

  sendResponse(res, {
    statusCode: 200,
    message: 'Booking cancelled successfully',
    data: booking,
  });
});

const getMyBookings = catchAsync(async (req, res) => {
  const bookings = await BookingService.getMyBookings(req.user._id, req.query);

  sendResponse(res, {
    statusCode: 200,
    message: 'Bookings retrieved successfully',
    data: bookings,
  });
});

export const BookingController = {
  bookClass,
  cancelBooking,
  getMyBookings,
};
