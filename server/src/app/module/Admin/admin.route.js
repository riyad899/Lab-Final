import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { AdminController } from './admin.controller.js';
import { updateUserStatusSchema } from './admin.validation.js';

const router = Router();

router.get('/stats', checkAuth('admin'), AdminController.getStats);
router.patch('/users/:id', checkAuth('admin'), validateReq(updateUserStatusSchema), AdminController.updateUserStatus);

export const AdminRoutes = router;
