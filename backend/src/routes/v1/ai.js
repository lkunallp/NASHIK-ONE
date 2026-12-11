'use strict';

const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const ComplaintAIController = require('../../ai/controllers/ComplaintAIController');
const { authenticate, authorize } = require('../../auth/middleware/AuthMiddleware');
const { ROLES } = require('../../constants/roles');

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI analysis requests. Please wait a minute and try again.',
  },
});

router.use(authenticate);

router.post('/analyze-complaint', aiLimiter, ComplaintAIController.analyze);
router.get('/complaints/:complaintId/analysis', ComplaintAIController.getByComplaint);
router.post(
  '/complaints/:complaintId/reanalyze',
  aiLimiter,
  authorize(ROLES.DEPARTMENT_OPERATOR, ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ComplaintAIController.reanalyze
);
router.patch(
  '/complaints/:complaintId/review',
  authorize(ROLES.DEPARTMENT_OPERATOR, ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ComplaintAIController.review
);
router.get(
  '/admin/metrics',
  authorize(ROLES.SUPER_ADMIN),
  ComplaintAIController.adminMetrics
);

module.exports = router;
