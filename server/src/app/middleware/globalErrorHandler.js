import { ZodError } from 'zod';
import { envVars } from '../config/env.js';
import { handleZodError } from '../errorHelpers/handleZodErrors.js';

export function globalErrorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errorSources = [];

  if (err instanceof ZodError) {
    const simplified = handleZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errorSources.length > 0 ? { errorSources } : {}),
    ...(envVars.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
}
