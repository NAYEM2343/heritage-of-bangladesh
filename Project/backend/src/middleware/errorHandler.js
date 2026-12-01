import env from '../config/env.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const isSyntaxError = err instanceof SyntaxError && err.status === 400 && 'body' in err;
  const statusCode = isSyntaxError ? 400 : err.statusCode || 500;
  const code = isSyntaxError ? 'INVALID_JSON' : err.code || 'INTERNAL_SERVER_ERROR';
  const message = isSyntaxError
    ? 'Malformed JSON payload in request body.'
    : err.message || 'An unexpected server error occurred.';

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(env.nodeEnv === 'development' && err.stack ? { stack: err.stack } : {}),
    },
  });
}
