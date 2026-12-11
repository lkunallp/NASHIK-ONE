'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * ConflictError (409)
 *
 * Thrown when a create/update operation would violate a uniqueness constraint
 * (e.g. duplicate email, duplicate complaint ID).
 *
 * @extends AppError
 */
class ConflictError extends AppError {
  /**
   * @param {string} message - Description of the conflict
   */
  constructor(message = 'A resource with that identifier already exists.') {
    super(message, HTTP_STATUS.CONFLICT, 'CONFLICT_ERROR');
  }
}

module.exports = ConflictError;
