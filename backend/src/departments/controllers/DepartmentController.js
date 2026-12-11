'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const DepartmentValidator = require('../validators/DepartmentValidator');
const DepartmentService = require('../services/DepartmentService');

const DepartmentController = {
  myDepartments: asyncHandler(async (req, res) => {
    const departments = await DepartmentService.getMyDepartments(req.user);
    return ApiResponse.success(res, 'User department memberships retrieved.', { departments });
  }),

  list: asyncHandler(async (req, res) => {
    const departments = await DepartmentService.listDepartments(req.user);
    return ApiResponse.success(res, 'Departments retrieved.', { departments });
  }),

  getById: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    const department = await DepartmentService.getDepartmentById(req.params.id, req.user);
    return ApiResponse.success(res, 'Department retrieved.', { department });
  }),

  members: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    const members = await DepartmentService.getDepartmentMembers(req.params.id, req.user);
    return ApiResponse.success(res, 'Department members retrieved.', { members });
  }),

  stats: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    const stats = await DepartmentService.getDepartmentStats(req.params.id, req.user);
    return ApiResponse.success(res, 'Department statistics retrieved.', { stats });
  }),

  performance: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    const performance = await DepartmentService.getDepartmentPerformance(req.params.id, req.user);
    return ApiResponse.success(res, 'Department performance retrieved.', { performance });
  }),

  complaints: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    const result = await DepartmentService.getDepartmentComplaints(req.params.id, req.query, req.user);
    return ApiResponse.success(res, 'Department complaints retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  addNote: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    DepartmentValidator.assertUuid(req.params.complaintId, 'complaint id');
    const payload = DepartmentValidator.validateNote(req.body);
    const note = await DepartmentService.addInternalNote(req.params.id, req.params.complaintId, payload, req.user);
    return ApiResponse.created(res, 'Internal operational note added.', { note });
  }),

  assignments: asyncHandler(async (req, res) => {
    DepartmentValidator.assertUuid(req.params.id, 'department id');
    DepartmentValidator.assertUuid(req.params.complaintId, 'complaint id');
    const assignments = await DepartmentService.getAssignmentHistory(req.params.id, req.params.complaintId, req.user);
    return ApiResponse.success(res, 'Complaint assignment history retrieved.', { assignments });
  }),
};

module.exports = DepartmentController;
