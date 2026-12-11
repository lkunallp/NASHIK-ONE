'use strict';

const { Router } = require('express');
const ServiceController = require('../../services/controllers/ServiceController');
const { authenticate, authorize } = require('../../auth/middleware/AuthMiddleware');
const { ROLES } = require('../../constants/roles');

const router = Router();

// Public read-only endpoints
router.get('/', ServiceController.overview);
router.get('/categories', ServiceController.categories);
router.get('/nearby', ServiceController.nearby);

router.get('/bus/routes', ServiceController.busRoutes);
router.get('/bus/routes/:id', ServiceController.busRouteById);
router.get('/bus/stops', ServiceController.busStops);
router.get('/bus/stops/:id', ServiceController.busStopById);
router.get('/bus/schedules', ServiceController.busSchedules);

router.get('/hotels', ServiceController.hotels);
router.get('/hotels/:id', ServiceController.hotelById);

router.get('/parking', ServiceController.parking);
router.get('/parking/:id', ServiceController.parkingById);

router.get('/ev-charging', ServiceController.evCharging);
router.get('/ev-charging/:id', ServiceController.evChargingById);

router.get('/emergency', ServiceController.emergency);
router.get('/emergency/:id', ServiceController.emergencyById);

router.get('/simhastha', ServiceController.simhastha);
router.get('/simhastha/:id', ServiceController.simhasthaById);

// Admin management endpoints (department_admin or super_admin)
router.post(
  '/manage/:module',
  authenticate,
  authorize(ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ServiceController.createResource
);
router.patch(
  '/manage/:module/:id',
  authenticate,
  authorize(ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN),
  ServiceController.updateResource
);

module.exports = router;
