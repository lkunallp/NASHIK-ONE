'use strict';

const ValidationError = require('../../errors/ValidationError');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_TYPES = ['complaint', 'announcement', 'system'];

const NotificationValidator = {
  assertUuid(value, label = 'id') {
    if (!value || typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new ValidationError(`Invalid ${label} format.`);
    }
    return value;
  },

  validateListQuery(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
    const unreadOnly = query.unreadOnly === 'true' || query.unreadOnly === true;
    const type = query.type ? String(query.type).trim() : undefined;
    if (type && !VALID_TYPES.includes(type)) {
      throw new ValidationError(`Invalid notification type. Allowed: ${VALID_TYPES.join(', ')}`);
    }
    return { page, limit, unreadOnly, type };
  },

  validatePreferencesBody(body = {}) {
    const allowedKeys = [
      'complaintUpdates',
      'assignmentAlerts',
      'aiCriticalAlerts',
      'inAppEnabled',
      'emailEnabled',
    ];
    const updates = {};
    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        if (typeof body[key] !== 'boolean') {
          throw new ValidationError(`${key} must be a boolean.`);
        }
        updates[key] = body[key];
      }
    }
    if (Object.keys(updates).length === 0) {
      throw new ValidationError('At least one notification preference boolean is required.');
    }
    return updates;
  },
};

module.exports = NotificationValidator;
