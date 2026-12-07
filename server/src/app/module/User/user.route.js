import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { UserController } from './user.controller.js';
import { updateProfileSchema } from './user.validation.js';

const router = Router();

router.get('/', UserController.getAllUsers);
router.get('/me', checkAuth('user', 'admin'), UserController.getMyProfile);
router.patch('/me', checkAuth('user', 'admin'), validateReq(updateProfileSchema), UserController.updateMyProfile);

export const UserRoutes = router;
