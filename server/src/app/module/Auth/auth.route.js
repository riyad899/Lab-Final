import { Router } from 'express';
import { validateReq } from '../../middleware/validateReq.js';
import { AuthController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.validation.js';

const router = Router();

router.post('/register', validateReq(registerSchema), AuthController.register);
router.post('/login', validateReq(loginSchema), AuthController.login);
router.post('/logout', AuthController.logout);

export const AuthRoutes = router;
