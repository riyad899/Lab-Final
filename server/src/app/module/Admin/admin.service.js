import AppError from '../../errorHelpers/appError.js';
import { User } from '../../schema/index.js';

async function getDashboardStats() {
  const [totalUsers, adminCount, blockedCount] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ isBlocked: true }),
  ]);

  return { totalUsers, adminCount, blockedCount };
}

async function updateUserStatus(userId, payload) {
  const user = await User.findByIdAndUpdate(userId, payload, { new: true }).select('-password');
  if (!user) {
    throw new AppError(404, 'User not found');
  }
  return user;
}

export const AdminService = {
  getDashboardStats,
  updateUserStatus,
};
