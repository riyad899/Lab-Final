import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { ClassController } from './class.controller.js';
import { createClassSchema, updateClassSchema } from './class.validation.js';

const router = Router();

router.get('/', ClassController.getAllClasses);
router.get('/:id', ClassController.getClassById);
router.post('/', checkAuth('admin'), validateReq(createClassSchema), ClassController.createClass);
router.patch('/:id', checkAuth('admin'), validateReq(updateClassSchema), ClassController.updateClass);
router.delete('/:id', checkAuth('admin'), ClassController.deleteClass);

export const ClassRoutes = router;
