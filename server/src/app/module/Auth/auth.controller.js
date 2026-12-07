import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { clearCookie, setCookie } from '../../utils/cookieHelper.js';
import { AuthService } from './auth.service.js';

const ACCESS_COOKIE_MAX_AGE = 10 * 60 * 1000; // 10 minutes
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

const register = catchAsync(async (req, res) => {
  const result = await AuthService.registerUser(req.body);
  setCookie(res, 'accessToken', result.accessToken, { maxAge: ACCESS_COOKIE_MAX_AGE });
  setCookie(res, 'refreshToken', result.refreshToken, { maxAge: REFRESH_COOKIE_MAX_AGE });

  sendResponse(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: { user: result.user, accessToken: result.accessToken },
  });
});

const login = catchAsync(async (req, res) => {
  const result = await AuthService.loginUser(req.body);
  setCookie(res, 'accessToken', result.accessToken, { maxAge: ACCESS_COOKIE_MAX_AGE });
  setCookie(res, 'refreshToken', result.refreshToken, { maxAge: REFRESH_COOKIE_MAX_AGE });

  sendResponse(res, {
    statusCode: 200,
    message: 'Logged in successfully',
    data: { user: result.user, accessToken: result.accessToken },
  });
});

const refreshToken = catchAsync(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  const result = await AuthService.refreshAccessToken(token);
  setCookie(res, 'accessToken', result.accessToken, { maxAge: ACCESS_COOKIE_MAX_AGE });

  sendResponse(res, {
    statusCode: 200,
    message: 'Access token refreshed successfully',
    data: result,
  });
});

const logout = catchAsync(async (req, res) => {
  clearCookie(res, 'accessToken');
  clearCookie(res, 'refreshToken');

  sendResponse(res, {
    statusCode: 200,
    message: 'Logged out successfully',
  });
});

const forgotPassword = catchAsync(async (req, res) => {
  const result = await AuthService.forgotPassword(req.body.email);

  sendResponse(res, {
    statusCode: 200,
    message: 'Password reset email sent (expires in 30 seconds)',
    data: result,
  });
});

const resetPassword = catchAsync(async (req, res) => {
  const result = await AuthService.resetPassword(req.body);

  sendResponse(res, {
    statusCode: 200,
    message: result.message,
  });
});

export const AuthController = {
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
};
