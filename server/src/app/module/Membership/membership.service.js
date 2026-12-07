import mongoose from 'mongoose';
import AppError from '../../errorHelpers/appError.js';
import { Membership, Plan } from '../../schema/index.js';

export function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addUtcDays(date, days) {
  const result = startOfUtcDay(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function calculateMembershipDates({ durationDays, latestEndDate = null, referenceDate = new Date() }) {
  const today = startOfUtcDay(referenceDate);
  const hasActiveOrQueued =
    latestEndDate !== null && startOfUtcDay(latestEndDate).getTime() >= today.getTime();

  const start_date = hasActiveOrQueued ? addUtcDays(latestEndDate, 1) : today;
  const end_date = addUtcDays(start_date, durationDays);

  return { start_date, end_date };
}

async function buyMembership(user, payload) {
  if (user.isBlocked) {
    throw new AppError(403, 'Account is blocked');
  }

  const planId = payload.planId || payload.plan;
  if (!mongoose.isValidObjectId(planId)) {
    throw new AppError(400, 'Invalid plan ID');
  }

  const plan = await Plan.findById(planId);
  if (!plan) {
    throw new AppError(404, 'Plan not found');
  }

  const today = startOfUtcDay(new Date());
  const latestMembership = await Membership.findOne({
    user: user._id,
    end_date: { $gte: today },
  }).sort({ end_date: -1 });

  const { start_date, end_date } = calculateMembershipDates({
    durationDays: plan.duration_days,
    latestEndDate: latestMembership ? latestMembership.end_date : null,
    referenceDate: today,
  });

  const membership = await Membership.create({
    user: user._id,
    plan: plan._id,
    start_date,
    end_date,
  });

  return Membership.findById(membership._id).populate('plan');
}

async function getMyMemberships(userId) {
  return Membership.find({ user: userId }).populate('plan').sort({ start_date: 1 });
}

async function getMyActiveMembership(userId) {
  const today = startOfUtcDay(new Date());
  return Membership.findOne({
    user: userId,
    start_date: { $lte: today },
    end_date: { $gte: today },
  }).populate('plan');
}

async function getAllMemberships() {
  return Membership.find()
    .populate('user', 'name email role')
    .populate('plan')
    .sort({ createdAt: -1 });
}

export const MembershipService = {
  buyMembership,
  getMyMemberships,
  getMyActiveMembership,
  getAllMemberships,
};
