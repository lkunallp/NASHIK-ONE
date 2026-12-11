'use strict';

const Validator = require('../../utils/validator');
const ValidationError = require('../../errors/ValidationError');

/**
 * AuthValidator
 *
 * Input validation schemas for authentication endpoints.
 * Uses the existing Validator utility — no duplicated logic.
 * Each method validates its data and throws ValidationError on failure.
 */
const AuthValidator = {
  /**
   * Validates registration input.
   * @param {object} body - req.body
   * @throws {ValidationError}
   */
  validateRegister(body) {
    new Validator(body)
      .required('name')
      .minLength('name', 2)
      .maxLength('name', 100)
      .required('email')
      .email('email')
      .required('password')
      .minLength('password', 8)
      .maxLength('password', 72)       // bcrypt max is 72 bytes
      .throwIfInvalid();

    // Extra: password must contain at least one number and one letter
    if (!/[a-zA-Z]/.test(body.password) || !/[0-9]/.test(body.password)) {
      throw new ValidationError('Validation failed.', [
        { field: 'password', message: 'Password must contain at least one letter and one number.' },
      ]);
    }
  },

  /**
   * Validates login input.
   * @param {object} body - req.body
   * @throws {ValidationError}
   */
  validateLogin(body) {
    new Validator(body)
      .required('email')
      .email('email')
      .required('password')
      .throwIfInvalid();
  },
};

module.exports = AuthValidator;
