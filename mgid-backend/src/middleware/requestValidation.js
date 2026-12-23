import { ApiError } from '../utils/ApiError.js';

/**
 * Validate req.params, req.query, and/or req.body against Zod schemas.
 * Stores parsed values in req.validated without mutating req.query.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validateRequest(schemas) {
  return (req, _res, next) => {
    try {
      const validated = {
        params: req.params,
        query: req.query,
        body: req.body
      };

      if (schemas.params) {
        validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        validated.body = schemas.body.parse(req.body);
      }

      req.validated = validated;
      next();
    } catch (err) {
      if (err?.name === 'ZodError') {
        const details = err.issues.reduce((acc, issue) => {
          const path = issue.path.join('.') || 'root';
          acc[path] = acc[path] || [];
          acc[path].push(issue.message);
          return acc;
        }, {});
        next(new ApiError(400, 'Request validation failed', 'VALIDATION_ERROR', details));
        return;
      }
      next(err);
    }
  };
}
