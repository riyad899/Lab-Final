import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { UserService } from './user.service.js';

const getAllUsers = catchAsync(async (req, res) => {
  const users = await UserService.getAllUsers();
  sendResponse(res, {
    statusCode: 200,
    message: 'Users retrieved successfully',
    data: users,
  });
});

const getMyProfile = catchAsync(async (req, res) => {
  const user = await UserService.getUserById(req.user._id);
  sendResponse(res, {
    statusCode: 200,
    message: 'Profile retrieved successfully',
    data: user,
  });
});

const updateMyProfile = catchAsync(async (req, res) => {
  const user = await UserService.updateProfile(req.user._id, req.body);
  sendResponse(res, {
    statusCode: 200,
    message: 'Profile updated successfully',
    data: user,
  });
});

export const UserController = {
  getAllUsers,
  getMyProfile,
  updateMyProfile,
};
