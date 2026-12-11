'use strict';

const ValidationError = require('../errors/ValidationError');

/**
 * Validator Utility
 *
 * Lightweight, schema-free validation helpers for common field types.
 * Designed to be used in controllers and validators/ files before passing
 * data to services. All validators return `{ valid, errors }` — they never
 * throw directly, allowing callers to accumulate multiple errors.
 *
 * Usage pattern:
 *   const v = new Validator(req.body);
 *   v.required('email').email('email').required('password').minLength('password', 8);
 *   v.throwIfInvalid();  // throws ValidationError if any rule failed
 */

class Validator {
  /**
   * @param {object} data - The raw request data to validate (e.g. req.body)
   */
  constructor(data = {}) {
    this.data   = data;
    this.errors = [];
  }

  // ─── Fluent Rules ─────────────────────────────────────────────────────────────

  /**
   * Field must be present and non-empty.
   * @param {string} field
   * @returns {this}
   */
  required(field) {
    const value = this.data[field];
    if (value === undefined || value === null || String(value).trim() === '') {
      this.errors.push({ field, message: `${field} is required.` });
    }
    return this;
  }

  /**
   * Field must be a valid email address.
   * @param {string} field
   * @returns {this}
   */
  email(field) {
    const value = this.data[field];
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.errors.push({ field, message: `${field} must be a valid email address.` });
    }
    return this;
  }

  /**
   * String field must be at least `min` characters long.
   * @param {string} field
   * @param {number} min
   * @returns {this}
   */
  minLength(field, min) {
    const value = this.data[field];
    if (value && String(value).length < min) {
      this.errors.push({ field, message: `${field} must be at least ${min} characters.` });
    }
    return this;
  }

  /**
   * String field must be at most `max` characters long.
   * @param {string} field
   * @param {number} max
   * @returns {this}
   */
  maxLength(field, max) {
    const value = this.data[field];
    if (value && String(value).length > max) {
      this.errors.push({ field, message: `${field} must be at most ${max} characters.` });
    }
    return this;
  }

  /**
   * Field must be one of the allowed values.
   * @param {string} field
   * @param {Array}  allowed
   * @returns {this}
   */
  oneOf(field, allowed) {
    const value = this.data[field];
    if (value !== undefined && !allowed.includes(value)) {
      this.errors.push({
        field,
        message: `${field} must be one of: ${allowed.join(', ')}.`,
      });
    }
    return this;
  }

  /**
   * Field must be a valid UUID v4.
   * @param {string} field
   * @returns {this}
   */
  uuid(field) {
    const value = this.data[field];
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (value && !UUID_RE.test(value)) {
      this.errors.push({ field, message: `${field} must be a valid UUID.` });
    }
    return this;
  }

  /**
   * Field must be a number (or numeric string) within an optional range.
   * @param {string}  field
   * @param {object}  [range]
   * @param {number}  [range.min]
   * @param {number}  [range.max]
   * @returns {this}
   */
  number(field, { min, max } = {}) {
    const value = this.data[field];
    if (value !== undefined) {
      const num = Number(value);
      if (isNaN(num)) {
        this.errors.push({ field, message: `${field} must be a number.` });
      } else {
        if (min !== undefined && num < min) {
          this.errors.push({ field, message: `${field} must be at least ${min}.` });
        }
        if (max !== undefined && num > max) {
          this.errors.push({ field, message: `${field} must be at most ${max}.` });
        }
      }
    }
    return this;
  }

  // ─── Result ──────────────────────────────────────────────────────────────────

  /** Returns true if no validation errors have been accumulated. */
  get isValid() {
    return this.errors.length === 0;
  }

  /**
   * Throws a ValidationError if any rules have failed.
   * Call this at the end of a validation chain.
   * @throws {ValidationError}
   */
  throwIfInvalid() {
    if (!this.isValid) {
      throw new ValidationError('Validation failed.', this.errors);
    }
  }
}

module.exports = Validator;
