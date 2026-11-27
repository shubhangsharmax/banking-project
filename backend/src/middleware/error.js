import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

export function notFound(req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', `The endpoint ${req.method} ${req.originalUrl} does not exist.`));
}

export function errorHandler(err, _req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE', message: 'That value already exists.' },
    });
  }

  if (err?.code === 'ER_NO_REFERENCED_ROW_2' || err?.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      success: false,
      error: { code: 'RELATION_CONFLICT', message: 'This operation conflicts with related records.' },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' },
    });
  }

  // Log server-side; never send SQL or stack traces to the client in production.
  console.error('[error]', err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: env.isProd
        ? 'Something went wrong. Please try again.'
        : err.message || 'Something went wrong.',
    },
  });
}
