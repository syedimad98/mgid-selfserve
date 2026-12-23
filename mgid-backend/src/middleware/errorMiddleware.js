import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.path}`,
    code: 'NOT_FOUND',
    details: {}
  });
}

export function errorHandler(err, req, res, _next) {
  const isApiError = err instanceof ApiError;
  const statusCode = isApiError ? err.statusCode : 500;
  const code = isApiError ? err.code : 'INTERNAL_SERVER_ERROR';
  const message = isApiError ? err.message : 'An unexpected error occurred';
  const details = isApiError ? err.details : {};

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.path,
      statusCode,
      code,
      message: err.message
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    details,
    ...(env.NODE_ENV === 'development' && !isApiError ? { stack: err.stack } : {})
  });
}
