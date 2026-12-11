'use strict';

/**
 * Complaint Status Constants
 *
 * Mirrors the `nashik_complaint_status` PostgreSQL enum.
 * Use these constants in services, repositories, and validators.
 */
const COMPLAINT_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
  CLOSED: 'closed',
};

/**
 * Ordered lifecycle stages — a complaint moves forward through these.
 * Backward transitions require admin privileges.
 */
const STATUS_LIFECYCLE = [
  COMPLAINT_STATUS.PENDING,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
  COMPLAINT_STATUS.CLOSED,
];

/**
 * Terminal statuses — no further transitions are allowed.
 */
const TERMINAL_STATUSES = new Set([
  COMPLAINT_STATUS.RESOLVED,
  COMPLAINT_STATUS.REJECTED,
  COMPLAINT_STATUS.CLOSED,
]);

/**
 * Returns true if the given status is terminal (no further transitions).
 * @param {string} status
 * @returns {boolean}
 */
function isTerminal(status) {
  return TERMINAL_STATUSES.has(status);
}

module.exports = { COMPLAINT_STATUS, STATUS_LIFECYCLE, TERMINAL_STATUSES, isTerminal };
