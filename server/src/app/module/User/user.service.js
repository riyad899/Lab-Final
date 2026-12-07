import AppError from '../../errorHelpers/appError.js';
import { User } from '../../schema/index.js';

async function getAllUsers() {
  return User.find().select('-password').sort({ createdAt: 1 });
}

async function getUserById(id) {
  const user = await User.findById(id).select('-password');
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return user;
}

async function updateProfile(id, payload) {
  const user = await User.findByIdAndUpdate(id, { name: payload.name }, { new: true }).select('-password');
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return user;
}

export const UserService = {
  getAllUsers,
  getUserById,
  updateProfile,
};
