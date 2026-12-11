'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const AdminValidator = require('../validators/AdminValidator');
const AdminService = require('../services/AdminService');

const AdminController = {
  overview: asyncHandler(async (req, res) => {
    const overview = await AdminService.getOverview();
    return ApiResponse.success(res, 'Admin overview retrieved.', { overview });
  }),

  listUsers: asyncHandler(async (req, res) => {
    const filters = AdminValidator.validateUserQuery(req.query);
    const result = await AdminService.listUsers(filters);
    return ApiResponse.success(res, 'Users retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  getUserById: asyncHandler(async (req, res) => {
    AdminValidator.assertUuid(req.params.id, 'user id');
    const user = await AdminService.getUserById(req.params.id);
    return ApiResponse.success(res, 'User retrieved.', { user });
  }),

  updateUserRole: asyncHandler(async (req, res) => {
    AdminValidator.assertUuid(req.params.id, 'user id');
    const payload = AdminValidator.validateUpdateRole(req.body);
    const user = await AdminService.updateUserRole(req.params.id, payload, req.user);
    return ApiResponse.success(res, 'User role updated.', { user });
  }),

  listDepartments: asyncHandler(async (req, res) => {
    const departments = await AdminService.listDepartments();
    return ApiResponse.success(res, 'Departments retrieved.', { departments });
  }),

  createDepartment: asyncHandler(async (req, res) => {
    const payload = AdminValidator.validateCreateDepartment(req.body);
    const department = await AdminService.createDepartment(payload);
    return ApiResponse.created(res, 'Department created.', { department });
  }),

  updateDepartment: asyncHandler(async (req, res) => {
    AdminValidator.assertUuid(req.params.id, 'department id');
    const payload = AdminValidator.validateUpdateDepartment(req.body);
    const department = await AdminService.updateDepartment(req.params.id, payload);
    return ApiResponse.success(res, 'Department updated.', { department });
  }),

  listComplaints: asyncHandler(async (req, res) => {
    const result = await AdminService.listComplaints(req.query);
    return ApiResponse.success(res, 'Admin complaints retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  activity: asyncHandler(async (req, res) => {
    const pagination = AdminValidator.validatePagination(req.query);
    const result = await AdminService.getActivity(pagination);
    return ApiResponse.success(res, 'Admin activity retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),
};

module.exports = AdminController;
