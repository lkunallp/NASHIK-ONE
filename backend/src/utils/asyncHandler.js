'use strict';

/**
 * asyncHandler
 *
 * Wraps an async Express route handler and forwards any rejected promise
 * to Express's `next(err)` error chain.
 *
 * Future routes never need try/catch blocks — any thrown AppError or
 * unhandled promise rejection is caught here and forwarded to errorHandler.js.
 *
 * Usage:
 *   router.get('/route', asyncHandler(async (req, res) => {
 *     const data = await someService.getData();
 *     ApiResponse.success(res, 'OK', data);
 *   }));
 *
 * @param {Function} fn - Async Express route handler (req, res, next) => Promise
 * @returns {Function} Express-compatible middleware function
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
