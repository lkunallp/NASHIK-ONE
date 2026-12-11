'use strict';

const HTTP_STATUS = require('../constants/httpStatus');

/**
 * AppError — Base Custom Error Class
 *
 * All application errors must extend this class.
 * Never throw raw `Error` objects in controllers, services, or repositories.
 *
 * @extends Error
 */
class AppError extends Error {
  /**
   * @param {string} message      - Human-readable error description
   * @param {number} statusCode   - HTTP status code (default 500)
   * @param {string} errorCode    - Machine-readable error code (e.g. 'NOT_FOUND')
   * @param {Array}  details      - Optional array of detail objects (e.g. field validation errors)
   */
  constructor(
    message = 'An unexpected error occurred.',
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    errorCode = 'INTERNAL_ERROR',
    details = []
  ) {
    super(message);

    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
    this.isOperational = true; // Distinguish from programmer errors (bugs)

    // Maintains proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Serialise to a plain object for JSON responses.
   * Stack trace is only included in development.
   * @param {boolean} includeStack
   * @returns {object}
   */
  toJSON(includeStack = false) {
    const obj = {
      success: false,
      message: this.message,
      code: this.errorCode,
      errors: this.details,
      timestamp: this.timestamp,
    };
    if (includeStack && this.stack) {
      obj.stack = this.stack;
    }
    return obj;
  }
}

module.exports = AppError;
