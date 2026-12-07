/**
 * Send a standardized JSON response.
 */
export function sendResponse(res, { statusCode = 200, success = true, message = '', data = null, meta = undefined }) {
  const payload = {
    success,
    message,
    ...(meta !== undefined ? { meta } : {}),
    data,
  };
  return res.status(statusCode).json(payload);
}
