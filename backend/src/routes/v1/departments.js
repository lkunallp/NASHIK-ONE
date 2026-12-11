'use strict';

const { Router } = require('express');
const DepartmentController = require('../../departments/controllers/DepartmentController');
const { authenticate, authorize } = require('../../auth/middleware/AuthMiddleware');
const { ROLES } = require('../../constants/roles');

const router = Router();

router.use(authenticate);
router.use(authorize(ROLES.DEPARTMENT_OPERATOR, ROLES.DEPARTMENT_ADMIN, ROLES.SUPER_ADMIN));

router.get('/me', DepartmentController.myDepartments);
router.get('/', DepartmentController.list);
router.get('/:id', DepartmentController.getById);
router.get('/:id/members', DepartmentController.members);
router.get('/:id/stats', DepartmentController.stats);
router.get('/:id/performance', DepartmentController.performance);
router.get('/:id/complaints', DepartmentController.complaints);
router.post('/:id/complaints/:complaintId/notes', DepartmentController.addNote);
router.get('/:id/complaints/:complaintId/assignments', DepartmentController.assignments);

module.exports = router;
