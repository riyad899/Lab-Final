import { Router } from 'express';
import { validateReq } from '../../middleware/validateReq.js';
import { AuthController } from './auth.controller.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from './auth.validation.js';

const router = Router();

router.post('/register', validateReq(registerSchema), AuthController.register);
router.post('/login', validateReq(loginSchema), AuthController.login);
router.post('/refresh-token', AuthController.refreshToken);
router.post('/logout', AuthController.logout);
router.post('/forgot-password', validateReq(forgotPasswordSchema), AuthController.forgotPassword);
router.post('/reset-password', validateReq(resetPasswordSchema), AuthController.resetPassword);

export const AuthRoutes = router;
