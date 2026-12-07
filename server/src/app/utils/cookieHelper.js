import { envVars } from '../config/env.js';

export function setCookie(res, name, value, options = {}) {
  res.cookie(name, value, {
    httpOnly: true,
    secure: envVars.NODE_ENV === 'production',
    sameSite: envVars.NODE_ENV === 'production' ? 'none' : 'lax',
    ...options,
  });
}

export function clearCookie(res, name, options = {}) {
  res.clearCookie(name, {
    httpOnly: true,
    secure: envVars.NODE_ENV === 'production',
    sameSite: envVars.NODE_ENV === 'production' ? 'none' : 'lax',
    ...options,
  });
}
