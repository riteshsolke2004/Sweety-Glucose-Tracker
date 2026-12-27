import { AppError } from '../utils/AppError.js';

export const formatZodIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));

export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return next(
      new AppError(400, 'Validation failed.', formatZodIssues(result.error.issues))
    );
  }

  req[source] = result.data;
  return next();
};
