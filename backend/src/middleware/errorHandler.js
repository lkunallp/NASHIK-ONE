'use strict';

const AppError = require('../errors/AppError');
const ApiResponse = require('../utils/ApiResponse');
const { createLogger } = require('../utils/logger');

const log = createLogger('ErrorHandler');

/**
 * errorHandler — Global Express Error Handling Middleware
 *
 * Must be registered as the LAST `app.use()` in app.js.
 * Catches every error forwarded via `next(err)` (including asyncHandler rejections).
 *
 * Behaviour:
 *  - AppError subclasses  → operational errors, safe to expose message & code.
 *  - Raw Error / unknown  → programmer bugs, log internally, return generic 500.
 *  - Development          → includes stack trace in response for debugging.
 *  - Production           → stack traces are never sent to the client.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const isDev = (process.env.NODE_ENV || 'development') === 'development';

  // ── Operational errors (thrown deliberately via AppError subclasses) ─────────
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      log.error(`[${err.errorCode}] ${err.message}`, isDev ? err : null);
    } else {
      log.warn(`[${err.errorCode}] ${err.message}`);
    }

    return res
      .status(err.statusCode)
      .json(err.toJSON(isDev));
  }

  // ── Unknown / programmer errors ───────────────────────────────────────────────
  log.error('Unhandled non-operational error', err);

  return ApiResponse.error(
    res,
    isDev ? err.message : 'An unexpected internal server error occurred.',
    500,
    'INTERNAL_ERROR',
    isDev && err.stack ? [{ detail: err.stack }] : []
  );
};

module.exports = errorHandler;
