import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { MembershipController } from './membership.controller.js';
import { buyMembershipSchema } from './membership.validation.js';

const router = Router();

router.post('/', checkAuth('user', 'admin'), validateReq(buyMembershipSchema), MembershipController.buyMembership);
router.post('/buy', checkAuth('user', 'admin'), validateReq(buyMembershipSchema), MembershipController.buyMembership);
router.get('/me', checkAuth('user', 'admin'), MembershipController.getMyMemberships);
router.get('/me/active', checkAuth('user', 'admin'), MembershipController.getMyActiveMembership);
router.get('/', checkAuth('admin'), MembershipController.getAllMemberships);

export const MembershipRoutes = router;
