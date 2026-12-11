'use strict';

const AppError = require('./AppError');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * DatabaseError (500)
 *
 * Thrown when Drizzle ORM or the PostgreSQL driver raises an unrecoverable
 * database error (e.g. constraint violation, query timeout).
 * Wrap raw DB errors in this class before letting them propagate.
 *
 * @extends AppError
 */
class DatabaseError extends AppError {
  /**
   * @param {string} message    - Description of the database error
   * @param {Error}  [original] - The original error from Drizzle/postgres.js (logged, never exposed)
   */
  constructor(
    message = 'A database error occurred. Please try again later.',
    original = null
  ) {
    super(message, HTTP_STATUS.INTERNAL_SERVER_ERROR, 'DATABASE_ERROR');
    // Attach original for internal logging only — never serialised to client
    this.original = original;
  }
}

module.exports = DatabaseError;
