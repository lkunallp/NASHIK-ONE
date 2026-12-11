'use strict';

const { Router } = require('express');
const rateLimit  = require('express-rate-limit');
const AuthController    = require('../../auth/controllers/AuthController');
const { authenticate, verifyRefreshToken } = require('../../auth/middleware/AuthMiddleware');

const router = Router();

// ─── Auth-specific Rate Limiter ───────────────────────────────────────────────
// Stricter than the global limiter — login brute force protection
const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000, // 15 minutes
  max:             20,              // 20 auth attempts per IP per window
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
    code:    'TOO_MANY_REQUESTS',
    errors:  [],
  },
});

// ─── Public Routes (no authentication required) ───────────────────────────────

/** POST /api/v1/auth/register */
router.post('/register', authLimiter, AuthController.register);

/** POST /api/v1/auth/login */
router.post('/login', authLimiter, AuthController.login);

/** POST /api/v1/auth/refresh — reads refresh token from HttpOnly cookie */
router.post('/refresh', verifyRefreshToken, AuthController.refresh);

// ─── Protected Routes (valid access token required) ───────────────────────────

/** POST /api/v1/auth/logout */
router.post('/logout', authenticate, AuthController.logout);

/** GET /api/v1/auth/me */
router.get('/me', authenticate, AuthController.me);

module.exports = router;
