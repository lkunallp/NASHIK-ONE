'use strict';

/**
 * Application User Roles
 *
 * Mirrors the `nashik_user_role` PostgreSQL enum.
 * Use these constants everywhere — never hardcode role strings.
 */
const ROLES = {
  CITIZEN: 'citizen',
  TOURIST: 'tourist',
  DEPARTMENT_OPERATOR: 'department_operator',
  DEPARTMENT_ADMIN: 'department_admin',
  SUPER_ADMIN: 'super_admin',
};

/**
 * Role hierarchy — higher index = more privilege.
 * Useful for "at least X role" checks.
 */
const ROLE_HIERARCHY = [
  ROLES.CITIZEN,
  ROLES.TOURIST,
  ROLES.DEPARTMENT_OPERATOR,
  ROLES.DEPARTMENT_ADMIN,
  ROLES.SUPER_ADMIN,
];

/**
 * Returns true if `userRole` has at least the privileges of `requiredRole`.
 * @param {string} userRole
 * @param {string} requiredRole
 * @returns {boolean}
 */
function hasRole(userRole, requiredRole) {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(requiredRole);
}

module.exports = { ROLES, ROLE_HIERARCHY, hasRole };
