import { ApiError, fail } from '../lib/api.js';

export const notFoundHandler = (_req, res) => {
  fail(res, 404, 'NOT_FOUND', 'Route not found');
};

export const errorHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    return fail(res, error.statusCode, error.code, error.message);
  }

  console.error(error);
  return fail(res, 500, 'INTERNAL_SERVER_ERROR', 'Something went wrong');
};
