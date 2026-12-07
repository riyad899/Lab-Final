import { Router } from 'express';
import { checkAuth } from '../../middleware/checkAuth.js';
import { validateReq } from '../../middleware/validateReq.js';
import { PlanController } from './plan.controller.js';
import { createPlanSchema, updatePlanSchema } from './plan.validation.js';

const router = Router();

router.get('/', PlanController.getAllPlans);
router.get('/:id', PlanController.getPlanById);
router.post('/', checkAuth('admin'), validateReq(createPlanSchema), PlanController.createPlan);
router.patch('/:id', checkAuth('admin'), validateReq(updatePlanSchema), PlanController.updatePlan);
router.delete('/:id', checkAuth('admin'), PlanController.deletePlan);

export const PlanRoutes = router;
