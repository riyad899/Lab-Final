import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { MembershipService } from './membership.service.js';

const buyMembership = catchAsync(async (req, res) => {
  const membership = await MembershipService.buyMembership(req.user, req.body);
  sendResponse(res, {
    statusCode: 201,
    message: 'Membership purchased successfully',
    data: membership,
  });
});

const getMyMemberships = catchAsync(async (req, res) => {
  const memberships = await MembershipService.getMyMemberships(req.user._id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Memberships retrieved successfully',
    data: memberships,
  });
});

const getMyActiveMembership = catchAsync(async (req, res) => {
  const membership = await MembershipService.getMyActiveMembership(req.user._id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Active membership retrieved successfully',
    data: membership,
  });
});

const getAllMemberships = catchAsync(async (req, res) => {
  const memberships = await MembershipService.getAllMemberships();
  sendResponse(res, {
    statusCode: 200,
    message: 'All memberships retrieved successfully',
    data: memberships,
  });
});

export const MembershipController = {
  buyMembership,
  getMyMemberships,
  getMyActiveMembership,
  getAllMemberships,
};
