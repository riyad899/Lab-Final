import mongoose from 'mongoose';
import AppError from '../../errorHelpers/appError.js';
import { Plan } from '../../schema/index.js';

function assertValidObjectId(id, label = 'plan ID') {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(400, `Invalid ${label}`);
  }
}

async function createPlan(payload) {
  return Plan.create(payload);
}

async function getAllPlans() {
  return Plan.find().sort({ duration_days: 1, price: 1 });
}

async function getPlanById(id) {
  assertValidObjectId(id);
  const plan = await Plan.findById(id);
  if (!plan) {
    throw new AppError(404, 'Plan not found');
  }
  return plan;
}

async function updatePlan(id, payload) {
  assertValidObjectId(id);
  const plan = await Plan.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!plan) {
    throw new AppError(404, 'Plan not found');
  }
  return plan;
}

async function deletePlan(id) {
  assertValidObjectId(id);
  const plan = await Plan.findByIdAndDelete(id);
  if (!plan) {
    throw new AppError(404, 'Plan not found');
  }
  return plan;
}

export const PlanService = {
  createPlan,
  getAllPlans,
  getPlanById,
  updatePlan,
  deletePlan,
};
