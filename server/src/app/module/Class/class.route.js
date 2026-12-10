import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { BookingController } from '../Booking/booking.controller.js';
import { bookClassParamSchema } from '../Booking/booking.validation.js';
import { ClassController } from './class.controller.js';
import { createClassSchema, updateClassSchema } from './class.validation.js';

const router = Router();

router.get('/', ClassController.getAllClasses);
router.get('/:id', ClassController.getClassById);
router.get('/:classId', validateReq(bookClassParamSchema), ClassController.getClassById);
router.post('/', checkAuth('admin'), validateReq(createClassSchema), ClassController.createClass);
router.post('/:classId/book', checkAuth('user', 'admin'), validateReq(bookClassParamSchema), BookingController.bookClass);
router.patch('/:id', checkAuth('admin'), validateReq(updateClassSchema), ClassController.updateClass);
router.delete('/:id', checkAuth('admin'), ClassController.deleteClass);
router.post('/:classId/book', checkAuth('user', 'admin'), validateReq(bookClassParamSchema), BookingController.bookClass);

export const ClassRoutes = router;
