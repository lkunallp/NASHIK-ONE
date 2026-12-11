'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * ValidationError (400)
 *
 * Thrown when request input fails schema or business-rule validation.
 * `details` should contain an array of `{ field, message }` objects.
 *
 * @extends AppError
 */
class ValidationError extends AppError {
  /**
   * @param {string} message  - Summary of the validation failure
   * @param {Array}  errors   - Array of { field: string, message: string }
   */
  constructor(message = 'Validation failed.', errors = []) {
    super(message, HTTP_STATUS.BAD_REQUEST, 'VALIDATION_ERROR', errors);
  }
}

module.exports = ValidationError;
