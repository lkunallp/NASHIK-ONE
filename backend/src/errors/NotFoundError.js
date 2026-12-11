'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * NotFoundError (404)
 *
 * Thrown when a requested resource does not exist.
 *
 * @extends AppError
 */
class NotFoundError extends AppError {
  /**
   * @param {string} resource - Optional resource name (e.g. 'Complaint', 'User')
   */
  constructor(resource = 'Resource') {
    super(`${resource} not found.`, HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
  }
}

module.exports = NotFoundError;
