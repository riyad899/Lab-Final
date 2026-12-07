import AppError from '../../errorHelpers/appError.js';
import { comparePassword, hashPassword } from '../../lib/auth.js';
import { User } from '../../schema/index.js';
import { createToken } from '../../utils/tokenHelper.js';
import { envVars } from '../../config/env.js';

async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, 'Email already registered');
  }

  const hashedPassword = await hashPassword(password);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = createToken(payload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES_IN);
  const refreshToken = createToken(payload, envVars.JWT_REFRESH_SECRET, envVars.JWT_REFRESH_EXPIRES_IN);

  return {
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    accessToken,
    refreshToken,
  };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError(401, 'Invalid email or password');
  }
  if (user.isBlocked) {
    throw new AppError(403, 'Account is blocked');
  }

  const isMatch = await comparePassword(password, user.password);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password');
  }

  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = createToken(payload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES_IN);
  const refreshToken = createToken(payload, envVars.JWT_REFRESH_SECRET, envVars.JWT_REFRESH_EXPIRES_IN);

  return {
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    accessToken,
    refreshToken,
  };
}

export const AuthService = {
  registerUser,
  loginUser,
};
