import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
<<<<<<< HEAD
import { ClassController } from './class.controller.js';
import { createClassSchema, updateClassSchema } from './class.validation.js';
=======
import { BookingController } from '../Booking/booking.controller.js';
import { bookClassParamSchema } from '../Booking/booking.validation.js';
import { ClassController } from './class.controller.js';
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3

const router = Router();

router.get('/', ClassController.getAllClasses);
<<<<<<< HEAD
router.get('/:id', ClassController.getClassById);
router.post('/', checkAuth('admin'), validateReq(createClassSchema), ClassController.createClass);
router.patch('/:id', checkAuth('admin'), validateReq(updateClassSchema), ClassController.updateClass);
router.delete('/:id', checkAuth('admin'), ClassController.deleteClass);
=======
router.get('/:classId', validateReq(bookClassParamSchema), ClassController.getClassById);
router.post('/:classId/book', checkAuth('user', 'admin'), validateReq(bookClassParamSchema), BookingController.bookClass);
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3

export const ClassRoutes = router;
