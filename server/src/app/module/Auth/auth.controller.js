import { catchAsync } from '../../shared/catchAsync.js';
import { sendResponse } from '../../shared/sendResponse.js';
import { clearCookie, setCookie } from '../../utils/cookieHelper.js';
import { AuthService } from './auth.service.js';

const register = catchAsync(async (req, res) => {
  const result = await AuthService.registerUser(req.body);
  setCookie(res, 'accessToken', result.accessToken);
  setCookie(res, 'refreshToken', result.refreshToken);

  sendResponse(res, {
    statusCode: 201,
    message: 'User registered successfully',
    data: { user: result.user, accessToken: result.accessToken },
  });
});

const login = catchAsync(async (req, res) => {
  const result = await AuthService.loginUser(req.body);
  setCookie(res, 'accessToken', result.accessToken);
  setCookie(res, 'refreshToken', result.refreshToken);

  sendResponse(res, {
    statusCode: 200,
    message: 'Logged in successfully',
    data: { user: result.user, accessToken: result.accessToken },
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

export const AuthController = {
  register,
  login,
  logout,
};
