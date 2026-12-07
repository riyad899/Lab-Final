import { Router } from 'express';
import { AdminRoutes } from '../module/Admin/admin.route.js';
import { AuthRoutes } from '../module/Auth/auth.route.js';
import { BookingRoutes } from '../module/Booking/booking.route.js';
import { ClassRoutes } from '../module/Class/class.route.js';
import { MembershipRoutes } from '../module/Membership/membership.route.js';
import { PlanRoutes } from '../module/Plan/plan.route.js';
import { UserRoutes } from '../module/User/user.route.js';

const router = Router();

const moduleRoutes = [
  { path: '/auth', route: AuthRoutes },
  { path: '/users', route: UserRoutes },
  { path: '/admin', route: AdminRoutes },
  { path: '/plans', route: PlanRoutes },
  { path: '/classes', route: ClassRoutes },
  { path: '/memberships', route: MembershipRoutes },
  { path: '/bookings', route: BookingRoutes },
];

moduleRoutes.forEach(({ path, route }) => router.use(path, route));


export default router;
