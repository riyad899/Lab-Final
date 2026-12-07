import crypto from 'crypto';
import nodemailer from 'nodemailer';
import AppError from '../../errorHelpers/appError.js';
import { comparePassword, hashPassword } from '../../lib/auth.js';
import { PasswordReset, User } from '../../schema/index.js';
import { createToken, verifyToken } from '../../utils/tokenHelper.js';
import { envVars } from '../../config/env.js';

const FORGOT_PASSWORD_TTL_MS = 30 * 1000; // 30 seconds

function createMailer() {
  return nodemailer.createTransport({
    host: envVars.EMAIL_SENDER_SMTP_HOST,
    port: envVars.EMAIL_SENDER_SMTP_PORT,
    secure: envVars.EMAIL_SENDER_SMTP_PORT === 465,
    auth: {
      user: envVars.EMAIL_SENDER_SMTP_USER,
      pass: (envVars.EMAIL_SENDER_SMTP_PASS || '').replace(/\s+/g, ''),
    },
  });
}

function issueAuthTokens(user) {
  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = createToken(payload, envVars.JWT_ACCESS_SECRET, envVars.JWT_ACCESS_EXPIRES_IN);
  const refreshToken = createToken(payload, envVars.JWT_REFRESH_SECRET, envVars.JWT_REFRESH_EXPIRES_IN);
  return { accessToken, refreshToken };
}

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

  const tokens = issueAuthTokens(user);
  return {
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    ...tokens,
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

  const tokens = issueAuthTokens(user);
  return {
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    ...tokens,
  };
}

async function refreshAccessToken(refreshToken) {
  if (!refreshToken) {
    throw new AppError(401, 'Refresh token is required');
  }

  let decoded;
  try {
    decoded = verifyToken(refreshToken, envVars.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.userId).select('-password');
  if (!user) {
    throw new AppError(401, 'User not found');
  }
  if (user.isBlocked) {
    throw new AppError(403, 'Account is blocked');
  }

  const accessToken = createToken(
    { userId: user._id.toString(), role: user.role },
    envVars.JWT_ACCESS_SECRET,
    envVars.JWT_ACCESS_EXPIRES_IN
  );

  return { accessToken };
}

async function forgotPassword(email) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError(404, 'No user found with this email');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + FORGOT_PASSWORD_TTL_MS);

  await PasswordReset.create({
    userId: user._id,
    token,
    expiresAt,
  });

  const resetLink = `${envVars.CLIENT_URL}/?resetToken=${token}`;
  const transporter = createMailer();

  await transporter.sendMail({
    from: envVars.EMAIL_SENDER_SMTP_FROM,
    to: user.email,
    subject: 'Password Reset Request (Expires in 30 seconds)',
    text: `Hello ${user.name},\n\nUse this token or link to reset your password within 30 seconds:\nToken: ${token}\nLink: ${resetLink}\n`,
    html: `<p>Hello ${user.name},</p><p>Click the link below to reset your password. <strong>This link expires in 30 seconds.</strong></p><p><a href="${resetLink}">Reset Password</a></p><p>Token: <code>${token}</code></p>`,
  });

  return { expiresInSeconds: 30 };
}

async function resetPassword({ token, newPassword }) {
  const resetRecord = await PasswordReset.findOne({ token, used: false });
  if (!resetRecord) {
    throw new AppError(400, 'Invalid or already used reset token');
  }

  if (resetRecord.expiresAt < new Date()) {
    throw new AppError(400, 'Reset token has expired (30 seconds limit)');
  }

  const hashedPassword = await hashPassword(newPassword);
  await User.findByIdAndUpdate(resetRecord.userId, { password: hashedPassword });

  resetRecord.used = true;
  await resetRecord.save();

  return { message: 'Password reset successful' };
}

export const AuthService = {
  registerUser,
  loginUser,
  refreshAccessToken,
  forgotPassword,
  resetPassword,
};
