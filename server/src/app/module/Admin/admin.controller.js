import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { AdminService } from './admin.service.js';

const getStats = catchAsync(async (req, res) => {
  const stats = await AdminService.getDashboardStats();
  sendResponse(res, {
    statusCode: 200,
    message: 'Admin stats retrieved successfully',
    data: stats,
  });
});

const updateUserStatus = catchAsync(async (req, res) => {
  const user = await AdminService.updateUserStatus(req.params.id, req.body);
  sendResponse(res, {
    statusCode: 200,
    message: 'User status updated successfully',
    data: user,
  });
});

export const AdminController = {
  getStats,
  updateUserStatus,
};
