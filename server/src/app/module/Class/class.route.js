import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { BookingController } from '../Booking/booking.controller.js';
import { bookClassParamSchema } from '../Booking/booking.validation.js';
import { ClassController } from './class.controller.js';

const router = Router();

router.get('/', ClassController.getAllClasses);
router.get('/:classId', validateReq(bookClassParamSchema), ClassController.getClassById);
router.post('/:classId/book', checkAuth('user', 'admin'), validateReq(bookClassParamSchema), BookingController.bookClass);

export const ClassRoutes = router;
