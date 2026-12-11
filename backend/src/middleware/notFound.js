'use strict';

const ApiResponse = require('../utils/ApiResponse');
const HTTP_STATUS = require('../constants/httpStatus');

/**
 * notFound — 404 Catch-All Middleware
 *
 * Registers after all valid routes in app.js.
 * Any request that falls through to this middleware gets a standardised
 * 404 ApiResponse — no raw Express "Cannot GET /path" strings.
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 */
const notFound = (req, res) => {
  return ApiResponse.error(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    HTTP_STATUS.NOT_FOUND,
    'NOT_FOUND'
  );
};

module.exports = notFound;
