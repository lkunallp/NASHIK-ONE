'use strict';

const { Router } = require('express');
const ComplaintController = require('../../complaints/controllers/ComplaintController');
const { authenticate, authorize } = require('../../auth/middleware/AuthMiddleware');
const { ROLES } = require('../../constants/roles');

const router = Router();

// All complaint endpoints require valid JWT authentication
router.use(authenticate);

router.get('/stats', ComplaintController.stats);
router.post('/', ComplaintController.create);
router.get('/', ComplaintController.list);
router.get('/:id', ComplaintController.getById);
router.patch('/:id', ComplaintController.update);
router.get('/:id/timeline', ComplaintController.timeline);

router.patch(
  '/:id/status',
  authorize(ROLES.DEPARTMENT_OPERATOR, ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ComplaintController.updateStatus
);

router.patch(
  '/:id/assign',
  authorize(ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ComplaintController.assign
);

module.exports = router;
