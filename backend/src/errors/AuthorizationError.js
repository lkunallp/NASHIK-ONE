'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * AuthorizationError (403)
 *
 * Thrown when an authenticated user lacks the required role/permission
 * to perform the requested operation.
 *
 * @extends AppError
 */
class AuthorizationError extends AppError {
  /**
   * @param {string} message - Reason for authorisation denial
   */
  constructor(message = 'You do not have permission to perform this action.') {
    super(message, HTTP_STATUS.FORBIDDEN, 'AUTHORIZATION_ERROR');
  }
}

module.exports = AuthorizationError;
