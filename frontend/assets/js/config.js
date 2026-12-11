/**
 * Nashik One — Frontend Configuration
 * Centralizes API base URL resolution, role routes, and UI constants.
 */
(function (global) {
  'use strict';

  function resolveApiBase() {
    if (global.__NASHIK_API_BASE__) {
      return String(global.__NASHIK_API_BASE__).replace(/\/+$/, '');
    }
    try {
      const stored = global.localStorage && global.localStorage.getItem('nashik_api_base');
      if (stored && /^https?:\/\//i.test(stored)) {
        return stored.replace(/\/+$/, '');
      }
    } catch {
      // Ignore storage restrictions
    }
    const host = global.location && global.location.hostname ? global.location.hostname : 'localhost';
    const proto = global.location && global.location.protocol === 'https:' ? 'https:' : 'http:';
    if (host === 'localhost' || host === '127.0.0.1') {
      return `${proto}//${host}:5001/api/v1`;
    }
    return '/api/v1';
  }

  const ROLE_HOME = {
    citizen: 'dashboard.html',
    tourist: 'dashboard.html',
    department: 'department-dashboard.html',
    department_operator: 'department-dashboard.html',
    department_admin: 'department-dashboard.html',
    staff: 'department-dashboard.html',
    admin: 'admin.html',
    super_admin: 'admin.html',
  };

  function getHomeForRole(role) {
    return ROLE_HOME[String(role || '').toLowerCase()] || 'dashboard.html';
  }

  global.NASHIK_CONFIG = {
    APP_NAME: 'Nashik One',
    API_BASE_URL: resolveApiBase(),
    ROLE_HOME,
    getHomeForRole,
  };
})(window);
