'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * AuthenticationError (401)
 *
 * Thrown when a request lacks valid credentials (missing/invalid/expired token).
 *
 * @extends AppError
 */
class AuthenticationError extends AppError {
  /**
   * @param {string} message - Reason for authentication failure
   */
  constructor(message = 'Authentication required. Please log in.') {
    super(message, HTTP_STATUS.UNAUTHORIZED, 'AUTHENTICATION_ERROR');
  }
}

module.exports = AuthenticationError;
