import { Router } from 'express';
import { AdminRoutes } from '../module/Admin/admin.route.js';
import { AuthRoutes } from '../module/Auth/auth.route.js';
import { UserRoutes } from '../module/User/user.route.js';

const router = Router();

const moduleRoutes = [
  { path: '/auth', route: AuthRoutes },
  { path: '/users', route: UserRoutes },
  { path: '/admin', route: AdminRoutes },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));

export default router;
