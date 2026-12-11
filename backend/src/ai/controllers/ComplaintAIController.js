'use strict';

const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/ApiResponse');
const ComplaintAIValidator = require('../validators/ComplaintAIValidator');
const ComplaintAIService = require('../services/ComplaintAIService');
const ComplaintRepository = require('../../complaints/repositories/ComplaintRepository');

const ComplaintAIController = {
  analyze: asyncHandler(async (req, res) => {
    const payload = ComplaintAIValidator.validateAnalyzeBody(req.body);
    if (payload.complaintId) {
      const complaint = await ComplaintRepository.findById(payload.complaintId);
      await ComplaintAIService._assertCanView(complaint, req.user);
      const { analysis, deduplicated } = await ComplaintAIService.analyzeAndPersist(complaint, {
        force: false,
      });
      const data =
        req.user.role === 'citizen' || req.user.role === 'tourist'
          ? ComplaintAIService._sanitizeForCitizen(analysis)
          : { ...analysis, isAdvisory: true };
      return ApiResponse.success(
        res,
        deduplicated ? 'Existing AI analysis returned.' : 'Complaint AI analysis completed.',
        { analysis: data, deduplicated }
      );
    }

    const analysis = await ComplaintAIService.analyzeAdhoc(payload);
    return ApiResponse.success(res, 'Advisory AI triage preview generated.', { analysis });
  }),

  getByComplaint: asyncHandler(async (req, res) => {
    ComplaintAIValidator.assertUuid(req.params.complaintId, 'complaintId');
    const analysis = await ComplaintAIService.getAnalysisForComplaint(
      req.params.complaintId,
      req.user
    );
    return ApiResponse.success(res, 'Complaint AI analysis retrieved.', { analysis });
  }),

  reanalyze: asyncHandler(async (req, res) => {
    ComplaintAIValidator.assertUuid(req.params.complaintId, 'complaintId');
    const analysis = await ComplaintAIService.reanalyzeComplaint(
      req.params.complaintId,
      req.user
    );
    return ApiResponse.success(res, 'Complaint AI analysis refreshed.', { analysis });
  }),

  review: asyncHandler(async (req, res) => {
    ComplaintAIValidator.assertUuid(req.params.complaintId, 'complaintId');
    const payload = ComplaintAIValidator.validateReviewBody(req.body);
    const analysis = await ComplaintAIService.reviewAnalysis(
      req.params.complaintId,
      payload,
      req.user
    );
    return ApiResponse.success(res, 'AI recommendation review recorded.', { analysis });
  }),

  adminMetrics: asyncHandler(async (req, res) => {
    const metrics = await ComplaintAIService.getAdminMetrics();
    return ApiResponse.success(res, 'AI intelligence metrics retrieved.', { metrics });
  }),
};

module.exports = ComplaintAIController;
