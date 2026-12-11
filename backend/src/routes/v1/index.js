'use strict';

const { Router } = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse  = require('../../utils/ApiResponse');
const DatabaseManager = require('../../database/connection');
const authRouter   = require('./auth');
const complaintsRouter = require('./complaints');
const departmentsRouter = require('./departments');
const adminRouter = require('./admin');
const aiRouter = require('./ai');
const notificationsRouter = require('./notifications');
const servicesRouter = require('./services');

const router = Router();

// ─── Auth Module ──────────────────────────────────────────────────────────────
router.use('/auth', authRouter);

// ─── Complaints Module ────────────────────────────────────────────────────────
router.use('/complaints', complaintsRouter);

// ─── Departments Module ───────────────────────────────────────────────────────
router.use('/departments', departmentsRouter);

// ─── Admin Module ─────────────────────────────────────────────────────────────
router.use('/admin', adminRouter);

// ─── AI Intelligence Module ───────────────────────────────────────────────────
router.use('/ai', aiRouter);

// ─── Notifications Module ─────────────────────────────────────────────────────
router.use('/notifications', notificationsRouter);

// ─── Smart City Services Module ───────────────────────────────────────────────
router.use('/services', servicesRouter);

/**
 * GET /api/v1/health
 * Server liveness check — always responds if Express is running.
 */
router.get('/health', (req, res) => {
  return ApiResponse.success(res, 'Server is healthy.', {
    version:     '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp:   new Date().toISOString(),
  });
});

/**
 * GET /api/v1/health/database
 * Database liveness check — runs SELECT 1 and reports latency.
 */
router.get('/health/database', asyncHandler(async (req, res) => {
  const result = await DatabaseManager.healthCheck();
  const statusCode = result.status === 'connected' ? 200 : 503;

  return res.status(statusCode).json({
    success: result.status === 'connected',
    message: result.status === 'connected'
      ? 'Database is connected.'
      : 'Database is not connected.',
    data: result,
    meta: {},
  });
}));

module.exports = router;
