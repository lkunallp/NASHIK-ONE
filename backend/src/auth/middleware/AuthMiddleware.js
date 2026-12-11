'use strict';

const jwt             = require('jsonwebtoken');
const AuthenticationError = require('../../errors/AuthenticationError');
const AuthorizationError  = require('../../errors/AuthorizationError');
const MESSAGES            = require('../../constants/messages');
const { hasRole }         = require('../../constants/roles');
const env                 = require('../../config/env');

const ACCESS_TOKEN_SECRET = env.JWT_SECRET || 'dev-access-secret';

/**
 * authenticate
 *
 * Verifies the Bearer access token from the Authorization header.
 * On success, attaches `req.user = { id, email, role }` for downstream use.
 * On failure, throws AuthenticationError (caught by asyncHandler → errorHandler).
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError(MESSAGES.AUTH.UNAUTHORIZED));
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AuthenticationError(MESSAGES.AUTH.TOKEN_EXPIRED));
    }
    return next(new AuthenticationError(MESSAGES.AUTH.TOKEN_INVALID));
  }
};

/**
 * authorize
 *
 * Role-based access control middleware factory.
 * Must be called AFTER `authenticate`.
 *
 * Usage:
 *   router.delete('/admin/users/:id', authenticate, authorize('super_admin'), handler)
 *   router.get('/staff', authenticate, authorize('department_operator', 'super_admin'), handler)
 *
 * @param {...string} roles - One or more allowed role strings
 * @returns {Function} Express middleware
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AuthenticationError(MESSAGES.AUTH.UNAUTHORIZED));
  }

  // Allow if user's role matches any of the permitted roles (or has higher hierarchy)
  const permitted = roles.some((role) => hasRole(req.user.role, role));
  if (!permitted) {
    return next(new AuthorizationError(MESSAGES.FORBIDDEN));
  }

  next();
};

/**
 * verifyRefreshToken
 *
 * Reads the refresh token from the HttpOnly cookie `refreshToken`.
 * Attaches it to `req.refreshToken` for use in the refresh controller.
 * Throws AuthenticationError if cookie is absent.
 *
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const verifyRefreshToken = (req, res, next) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    return next(new AuthenticationError(MESSAGES.AUTH.TOKEN_EXPIRED));
  }
  req.refreshToken = token;
  next();
};

module.exports = { authenticate, authorize, verifyRefreshToken };
