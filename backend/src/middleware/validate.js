import { ApiError } from '../utils/http.js';

/**
 * Validate req.body / req.query / req.params with a Zod schema.
 * On success the parsed (and coerced) value replaces the original property.
 */
export function validate(schema, source = 'body') {
  return function validateMiddleware(req, _res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(
        new ApiError(422, 'VALIDATION_ERROR', 'Please check the submitted values.', details),
      );
    }
    req[source] = result.data;
    return next();
  };
}
