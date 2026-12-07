import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { PlanService } from './plan.service.js';

const createPlan = catchAsync(async (req, res) => {
  const plan = await PlanService.createPlan(req.body);
  sendResponse(res, {
    statusCode: 201,
    message: 'Plan created successfully',
    data: plan,
  });
});

const getAllPlans = catchAsync(async (req, res) => {
  const plans = await PlanService.getAllPlans();
  sendResponse(res, {
    statusCode: 200,
    message: 'Plans retrieved successfully',
    data: plans,
  });
});

const getPlanById = catchAsync(async (req, res) => {
  const plan = await PlanService.getPlanById(req.params.id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Plan retrieved successfully',
    data: plan,
  });
});

const updatePlan = catchAsync(async (req, res) => {
  const plan = await PlanService.updatePlan(req.params.id, req.body);
  sendResponse(res, {
    statusCode: 200,
    message: 'Plan updated successfully',
    data: plan,
  });
});

const deletePlan = catchAsync(async (req, res) => {
  const plan = await PlanService.deletePlan(req.params.id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Plan deleted successfully',
    data: plan,
  });
});

export const PlanController = {
  createPlan,
  getAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
};
