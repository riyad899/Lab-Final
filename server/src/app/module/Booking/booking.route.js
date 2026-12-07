import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { BookingController } from './booking.controller.js';
import {
  bookClassSchema,
  cancelBookingSchema,
  getMyBookingsSchema,
} from './booking.validation.js';

const router = Router();

router.get('/my', checkAuth('user', 'admin'), validateReq(getMyBookingsSchema), BookingController.getMyBookings);
router.post('/', checkAuth('user', 'admin'), validateReq(bookClassSchema), BookingController.bookClass);
router.patch('/:bookingId/cancel', checkAuth('user', 'admin'), validateReq(cancelBookingSchema), BookingController.cancelBooking);
router.delete('/:bookingId', checkAuth('user', 'admin'), validateReq(cancelBookingSchema), BookingController.cancelBooking);

export const BookingRoutes = router;
