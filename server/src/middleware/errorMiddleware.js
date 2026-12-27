import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { formatZodIssues } from './validateMiddleware.js';

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const mapPrismaKnownError = (err) => {
  switch (err.code) {
    case 'P2002': {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : 'unique field';
      return {
        statusCode: 409,
        message: `A record with this ${target} already exists.`,
      };
    }
    case 'P2025':
      return {
        statusCode: 404,
        message: 'Requested resource was not found.',
      };
    case 'P2003':
      return {
        statusCode: 400,
        message: 'Referenced resource does not exist.',
      };
    default:
      return null;
  }
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let errors = err.errors || undefined;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed.';
    errors = formatZodIssues(err.issues);
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = mapPrismaKnownError(err);
    if (mapped) {
      statusCode = mapped.statusCode;
      message = mapped.message;
    }
  } else if (err instanceof Prisma.PrismaClientInitializationError) {
    statusCode = 503;
    message = 'Database service is currently unavailable.';
  } else if (!err.isOperational && env.isProduction) {
    statusCode = 500;
    message = 'Internal server error.';
    errors = undefined;
  }

  const response = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    response.errors = errors;
  }

  if (!env.isProduction && err.stack && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
