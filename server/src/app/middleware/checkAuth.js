import AppError from '../errorHelpers/appError.js';
import { verifyToken } from '../utils/tokenHelper.js';
import { catchAsync } from '../shared/catchAsync.js';
import { User } from '../schema/index.js';

/**
 * Verify JWT bearer/cookie token and optionally restrict by user role.
 */
export function checkAuth(...allowedRoles) {
  return catchAsync(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token =
      (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null) ||
      req.cookies?.accessToken;

    if (!token) {
      throw new AppError(401, 'Unauthorized: token missing');
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      throw new AppError(401, 'Unauthorized: user not found');
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      throw new AppError(403, 'Forbidden: insufficient permissions');
    }

    req.user = user;
    next();
  });
}
