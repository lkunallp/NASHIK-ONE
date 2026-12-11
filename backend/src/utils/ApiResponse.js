'use strict';

const HTTP_STATUS = require('../constants/httpStatus');

/**
 * ApiResponse
 *
 * Centralised factory for all JSON API responses.
 * Every controller MUST use this — never call `res.json()` directly.
 *
 * Success envelope:
 *   { success: true,  message, data, meta }
 *
 * Error envelope:
 *   { success: false, message, code, errors }
 */
class ApiResponse {
  // ─── Success Responses ────────────────────────────────────────────────────────

  /**
   * 200 OK — generic success with data payload.
   * @param {import('express').Response} res
   * @param {string} message
   * @param {*} [data=null]
   * @param {object} [meta={}]
   */
  static success(res, message = 'Request successful.', data = null, meta = {}) {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message,
      data,
      meta,
    });
  }

  /**
   * 201 Created — resource creation confirmed.
   * @param {import('express').Response} res
   * @param {string} message
   * @param {*} [data=null]
   */
  static created(res, message = 'Resource created successfully.', data = null) {
    return res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message,
      data,
      meta: {},
    });
  }

  /**
   * 200 OK — resource update confirmed.
   * @param {import('express').Response} res
   * @param {string} message
   * @param {*} [data=null]
   */
  static updated(res, message = 'Resource updated successfully.', data = null) {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message,
      data,
      meta: {},
    });
  }

  /**
   * 200 OK — resource deletion confirmed.
   * @param {import('express').Response} res
   * @param {string} [message]
   */
  static deleted(res, message = 'Resource deleted successfully.') {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message,
      data: null,
      meta: {},
    });
  }

  /**
   * 200 OK — paginated list response.
   * `meta` must include: { total, page, limit, totalPages }.
   * @param {import('express').Response} res
   * @param {string} message
   * @param {Array}  data
   * @param {object} meta - Pagination metadata from `pagination.js`
   */
  static paginated(res, message = 'Request successful.', data = [], meta = {}) {
    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message,
      data,
      meta,
    });
  }

  // ─── Error Responses ──────────────────────────────────────────────────────────

  /**
   * Generic error response.
   * Prefer throwing `AppError` subclasses and letting `errorHandler.js` call this,
   * rather than calling it directly in controllers.
   *
   * @param {import('express').Response} res
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {string} [code='ERROR']
   * @param {Array}  [errors=[]]
   */
  static error(
    res,
    message = 'An unexpected error occurred.',
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code = 'ERROR',
    errors = []
  ) {
    return res.status(statusCode).json({
      success: false,
      message,
      code,
      errors,
    });
  }
}

module.exports = ApiResponse;
