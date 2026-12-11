'use strict';

const { Router } = require('express');
const AdminController = require('../../admin/controllers/AdminController');
const { authenticate, authorize } = require('../../auth/middleware/AuthMiddleware');
const { ROLES } = require('../../constants/roles');

const router = Router();

// All /api/v1/admin routes require super_admin role
router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

router.get('/overview', AdminController.overview);

router.get('/users', AdminController.listUsers);
router.get('/users/:id', AdminController.getUserById);
router.patch('/users/:id/role', AdminController.updateUserRole);

router.get('/departments', AdminController.listDepartments);
router.post('/departments', AdminController.createDepartment);
router.patch('/departments/:id', AdminController.updateDepartment);

router.get('/complaints', AdminController.listComplaints);
router.get('/activity', AdminController.activity);

module.exports = router;
