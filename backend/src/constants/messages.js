'use strict';

/**
 * Standard API Response Messages
 *
 * Canonical message strings for all API operations.
 * Never hardcode response text in controllers — import from here.
 */
const MESSAGES = {
  // Generic
  SUCCESS: 'Request successful.',
  CREATED: 'Resource created successfully.',
  UPDATED: 'Resource updated successfully.',
  DELETED: 'Resource deleted successfully.',
  NOT_FOUND: 'Resource not found.',
  INTERNAL_ERROR: 'An unexpected internal server error occurred.',
  VALIDATION_ERROR: 'Validation failed. Please check the provided data.',
  UNAUTHORIZED: 'Authentication required. Please log in.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  CONFLICT: 'A resource with that identifier already exists.',
  TOO_MANY_REQUESTS: 'Too many requests. Please try again later.',

  // Auth
  AUTH: {
    LOGIN_SUCCESS: 'Login successful.',
    LOGOUT_SUCCESS: 'Logout successful.',
    REGISTER_SUCCESS: 'Account created successfully.',
    TOKEN_REFRESHED: 'Access token refreshed.',
    INVALID_CREDENTIALS: 'Invalid email or password.',
    TOKEN_EXPIRED: 'Your session has expired. Please log in again.',
    TOKEN_INVALID: 'Invalid or malformed token.',
    ACCOUNT_NOT_VERIFIED: 'Your account is pending verification.',
  },

  // Complaint
  COMPLAINT: {
    CREATED: 'Complaint submitted successfully.',
    UPDATED: 'Complaint updated successfully.',
    DELETED: 'Complaint deleted successfully.',
    NOT_FOUND: 'Complaint not found.',
    STATUS_CHANGED: 'Complaint status updated.',
    ALREADY_CLOSED: 'This complaint is already closed and cannot be modified.',
    FORBIDDEN: 'You can only manage your own complaints.',
  },

  // User / Profile
  USER: {
    NOT_FOUND: 'User not found.',
    PROFILE_UPDATED: 'Profile updated successfully.',
    PASSWORD_CHANGED: 'Password changed successfully.',
    EMAIL_IN_USE: 'An account with that email already exists.',
  },

  // Database
  DB: {
    CONNECTION_SUCCESS: 'Database connected.',
    CONNECTION_FAILED: 'Database connection failed.',
    QUERY_ERROR: 'A database error occurred.',
  },
};

module.exports = MESSAGES;
