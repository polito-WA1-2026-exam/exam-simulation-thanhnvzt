export class AppError extends Error {
  constructor(status, error, message, details = {}) {
    super(message);
    this.status = status;
    this.error = error;
    this.details = details;
  }
}

export function sendError(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: err.error,
      message: err.message,
      details: err.details,
    });
  }

  console.error(`${req.method} ${req.originalUrl} failed:`, err);
  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: 'Unexpected server error.',
  });
}

export function requireAuth(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();

  return res.status(401).json({
    error: 'AUTH_REQUIRED',
    message: 'Authentication is required.',
  });
}
