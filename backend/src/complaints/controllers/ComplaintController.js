'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const ComplaintValidator = require('../validators/ComplaintValidator');
const ComplaintService = require('../services/ComplaintService');

const ComplaintController = {
  create: asyncHandler(async (req, res) => {
    const payload = ComplaintValidator.validateCreate(req.body);
    const complaint = await ComplaintService.createComplaint(payload, req.user);
    return ApiResponse.created(res, 'Complaint registered successfully.', { complaint });
  }),

  list: asyncHandler(async (req, res) => {
    const result = await ComplaintService.listComplaints(req.query, req.user);
    return ApiResponse.success(res, 'Complaints retrieved.', result.items, {
      pagination: result.pagination,
    });
  }),

  stats: asyncHandler(async (req, res) => {
    const stats = await ComplaintService.getStats(req.user);
    return ApiResponse.success(res, 'Complaint statistics retrieved.', { stats });
  }),

  getById: asyncHandler(async (req, res) => {
    ComplaintValidator.assertUuid(req.params.id, 'complaint id');
    const complaint = await ComplaintService.getComplaintById(req.params.id, req.user);
    return ApiResponse.success(res, 'Complaint retrieved.', { complaint });
  }),

  update: asyncHandler(async (req, res) => {
    ComplaintValidator.assertUuid(req.params.id, 'complaint id');
    const patch = ComplaintValidator.validateUpdate(req.body);
    const complaint = await ComplaintService.updateComplaint(req.params.id, patch, req.user);
    return ApiResponse.success(res, 'Complaint updated.', { complaint });
  }),

  timeline: asyncHandler(async (req, res) => {
    ComplaintValidator.assertUuid(req.params.id, 'complaint id');
    const timeline = await ComplaintService.getComplaintTimeline(req.params.id, req.user);
    return ApiResponse.success(res, 'Complaint timeline retrieved.', { timeline });
  }),

  updateStatus: asyncHandler(async (req, res) => {
    ComplaintValidator.assertUuid(req.params.id, 'complaint id');
    const payload = ComplaintValidator.validateStatusUpdate(req.body);
    const result = await ComplaintService.updateComplaintStatus(req.params.id, payload, req.user);
    return ApiResponse.success(res, 'Complaint status updated.', result);
  }),

  assign: asyncHandler(async (req, res) => {
    ComplaintValidator.assertUuid(req.params.id, 'complaint id');
    const payload = ComplaintValidator.validateAssign(req.body);
    const complaint = await ComplaintService.assignComplaint(req.params.id, payload, req.user);
    return ApiResponse.success(res, 'Complaint assigned.', { complaint });
  }),
};

module.exports = ComplaintController;
