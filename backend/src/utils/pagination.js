'use strict';

/**
 * Pagination Utility
 *
 * Calculates all pagination metadata from `page` and `limit` query params.
 * Use `parsePaginationParams` in controllers to extract and sanitise params,
 * then pass the result to `BaseRepository.paginate()`.
 */

const DEFAULT_PAGE  = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT     = 100;

/**
 * Parses and sanitises raw query parameters into safe pagination values.
 *
 * @param {object} query          - Express `req.query` (or any plain object)
 * @param {string} [query.page]
 * @param {string} [query.limit]
 * @returns {{ page: number, limit: number, offset: number }}
 */
function parsePaginationParams(query = {}) {
  const page  = Math.max(1, parseInt(query.page,  10) || DEFAULT_PAGE);
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

/**
 * Builds the complete pagination metadata object for API responses.
 *
 * @param {object} options
 * @param {number} options.total   - Total number of matching records
 * @param {number} options.page    - Current page (1-indexed)
 * @param {number} options.limit   - Records per page
 * @returns {{
 *   total: number,
 *   page: number,
 *   limit: number,
 *   totalPages: number,
 *   nextPage: number|null,
 *   previousPage: number|null
 * }}
 */
function buildPaginationMeta({ total, page, limit }) {
  const totalPages = Math.ceil(total / limit) || 1;

  return {
    total,
    page,
    limit,
    totalPages,
    nextPage:     page < totalPages ? page + 1 : null,
    previousPage: page > 1         ? page - 1 : null,
  };
}

module.exports = { parsePaginationParams, buildPaginationMeta };
