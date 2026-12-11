'use strict';

const ValidationError = require('../../errors/ValidationError');
const { ROLES } = require('../../constants/roles');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const VALID_ROLES = Object.values(ROLES);

const AdminValidator = {
  assertUuid(value, label = 'id') {
    if (!value || typeof value !== 'string' || !UUID_REGEX.test(value)) {
      throw new ValidationError(`Invalid ${label} format.`);
    }
    return value;
  },

  validateUserQuery(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
    const role = query.role ? String(query.role).trim() : undefined;
    if (role && !VALID_ROLES.includes(role)) {
      throw new ValidationError(`Invalid role filter. Allowed: ${VALID_ROLES.join(', ')}`);
    }
    const search = query.search ? String(query.search).trim().slice(0, 120) : undefined;
    return { page, limit, role, search };
  },

  validateUpdateRole(body = {}) {
    const role = typeof body.role === 'string' ? body.role.trim() : '';
    if (!VALID_ROLES.includes(role)) {
      throw new ValidationError(`Invalid role. Allowed roles: ${VALID_ROLES.join(', ')}`);
    }
    return { role };
  },

  validateCreateDepartment(body = {}) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 120) {
      throw new ValidationError('Department name must be between 2 and 120 characters.');
    }

    const description =
      body.description !== undefined && body.description !== null
        ? String(body.description).trim().slice(0, 1000)
        : null;

    let headId = null;
    if (body.headId !== undefined && body.headId !== null && body.headId !== '') {
      headId = this.assertUuid(body.headId, 'headId');
    }

    return { name, description, headId };
  },

  validateUpdateDepartment(body = {}) {
    const updates = {};

    if (body.name !== undefined) {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (name.length < 2 || name.length > 120) {
        throw new ValidationError('Department name must be between 2 and 120 characters.');
      }
      updates.name = name;
    }

    if (body.description !== undefined) {
      updates.description =
        body.description === null ? null : String(body.description).trim().slice(0, 1000);
    }

    if (body.headId !== undefined) {
      updates.headId =
        body.headId === null || body.headId === ''
          ? null
          : this.assertUuid(body.headId, 'headId');
    }

    if (Object.keys(updates).length === 0) {
      throw new ValidationError('At least one field (name, description, headId) is required.');
    }

    return updates;
  },

  validatePagination(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 30));
    return { page, limit };
  },
};

module.exports = AdminValidator;
