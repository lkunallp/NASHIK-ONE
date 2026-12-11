'use strict';

const { ROLES } = require('../../constants/roles');
const { COMPLAINT_STATUS } = require('../../constants/complaintStatus');
const NotFoundError = require('../../errors/NotFoundError');
const AuthorizationError = require('../../errors/AuthorizationError');
const ValidationError = require('../../errors/ValidationError');
const DefaultComplaintRepository = require('../repositories/ComplaintRepository');
const DefaultComplaintAIService = require('../../ai/services/ComplaintAIService');
const DefaultNotificationService = require('../../notifications/services/NotificationService');

const ALLOWED_TRANSITIONS = {
  [COMPLAINT_STATUS.PENDING]: new Set([
    COMPLAINT_STATUS.IN_PROGRESS,
    COMPLAINT_STATUS.REJECTED,
    COMPLAINT_STATUS.CLOSED,
  ]),
  [COMPLAINT_STATUS.IN_PROGRESS]: new Set([
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.REJECTED,
    COMPLAINT_STATUS.PENDING,
  ]),
  [COMPLAINT_STATUS.RESOLVED]: new Set([
    COMPLAINT_STATUS.CLOSED,
    COMPLAINT_STATUS.IN_PROGRESS,
  ]),
  [COMPLAINT_STATUS.REJECTED]: new Set([]),
  [COMPLAINT_STATUS.CLOSED]: new Set([]),
};

class ComplaintService {
  constructor(
    repo = DefaultComplaintRepository,
    aiService = DefaultComplaintAIService,
    notificationService = DefaultNotificationService
  ) {
    this.repo = repo;
    this.aiService = aiService;
    this.notificationService = notificationService;
  }

  _isDeptRole(role) {
    return role === ROLES.DEPARTMENT_OPERATOR || role === ROLES.DEPARTMENT_ADMIN;
  }

  async _assertCanView(complaint, user) {
    if (!complaint) throw new NotFoundError('Complaint not found.');
    if (user.role === ROLES.SUPER_ADMIN) return;
    if (complaint.submittedById === user.id) return;

    if (this._isDeptRole(user.role)) {
      if (complaint.assignedToId && complaint.assignedToId === user.id) return;
      const deptIds = await this.repo.getUserDepartmentIds(user.id);
      if (complaint.departmentId && deptIds.includes(complaint.departmentId)) return;
    }

    throw new AuthorizationError('You are not authorized to access this complaint.');
  }

  async createComplaint(payload, user) {
    const complaint = await this.repo.createWithHistory(payload, user.id);
    if (this.aiService && typeof this.aiService.analyzeComplaintSafe === 'function') {
      void this.aiService.analyzeComplaintSafe(complaint);
    }
    if (this.notificationService && typeof this.notificationService.notifyComplaintSubmitted === 'function') {
      void this.notificationService.notifyComplaintSubmitted(complaint);
    }
    return complaint;
  }

  async listComplaints(query, user) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
    const filter = {
      page,
      limit,
      status: query.status || undefined,
      category: query.category || undefined,
      search: query.search ? String(query.search).trim() : undefined,
    };

    if (user.role === ROLES.SUPER_ADMIN) {
      if (query.departmentId) filter.departmentId = query.departmentId;
      return this.repo.findAll(filter);
    }

    if (this._isDeptRole(user.role)) {
      const deptIds = await this.repo.getUserDepartmentIds(user.id);
      if (deptIds.length === 0) {
        return { items: [], pagination: { page, limit, total: 0, totalPages: 1 } };
      }
      filter.departmentId = query.departmentId && deptIds.includes(query.departmentId)
        ? query.departmentId
        : deptIds[0];
      return this.repo.findAll(filter);
    }

    // Citizens and tourists only view their own complaints
    filter.submittedById = user.id;
    return this.repo.findAll(filter);
  }

  async getStats(user) {
    if (user.role === ROLES.SUPER_ADMIN) {
      return this.repo.getStats({});
    }
    if (this._isDeptRole(user.role)) {
      const deptIds = await this.repo.getUserDepartmentIds(user.id);
      if (deptIds.length === 0) {
        return { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, closed: 0 };
      }
      return this.repo.getStats({ departmentId: deptIds[0] });
    }
    return this.repo.getStats({ submittedById: user.id });
  }

  async getComplaintById(id, user) {
    const complaint = await this.repo.findById(id);
    await this._assertCanView(complaint, user);
    return complaint;
  }

  async getComplaintTimeline(id, user) {
    const complaint = await this.repo.findById(id);
    await this._assertCanView(complaint, user);
    return this.repo.findTimeline(id);
  }

  async updateComplaint(id, patch, user) {
    const complaint = await this.repo.findById(id);
    if (!complaint) throw new NotFoundError('Complaint not found.');

    const isOwner = complaint.submittedById === user.id;
    if (user.role !== ROLES.SUPER_ADMIN && !(isOwner && complaint.status === COMPLAINT_STATUS.PENDING)) {
      throw new AuthorizationError('Only super admins or the owner (while pending) may edit complaint details.');
    }

    return this.repo.updateDetails(id, patch);
  }

  async updateComplaintStatus(id, { status: newStatus, notes }, user) {
    if (user.role !== ROLES.SUPER_ADMIN && !this._isDeptRole(user.role)) {
      throw new AuthorizationError('Only authorized department staff or super admins can update complaint status.');
    }

    const complaint = await this.repo.findById(id);
    if (!complaint) throw new NotFoundError('Complaint not found.');

    if (this._isDeptRole(user.role)) {
      const deptIds = await this.repo.getUserDepartmentIds(user.id);
      const assignedToUser = complaint.assignedToId && complaint.assignedToId === user.id;
      const inUserDept = complaint.departmentId && deptIds.includes(complaint.departmentId);
      if (!assignedToUser && !inUserDept) {
        throw new AuthorizationError('You can only update complaints assigned to your department.');
      }
    }

    const previousStatus = complaint.status;
    if (previousStatus === newStatus) {
      throw new ValidationError(`Complaint is already in '${newStatus}' status.`);
    }

    const allowedNext = ALLOWED_TRANSITIONS[previousStatus];
    if (!allowedNext || !allowedNext.has(newStatus)) {
      throw new ValidationError(
        `Invalid status transition from '${previousStatus}' to '${newStatus}'.`
      );
    }

    // Reopening from resolved -> in_progress requires super_admin
    if (previousStatus === COMPLAINT_STATUS.RESOLVED && newStatus === COMPLAINT_STATUS.IN_PROGRESS && user.role !== ROLES.SUPER_ADMIN) {
      throw new AuthorizationError('Only super administrators can reopen a resolved complaint.');
    }

    const resolvedAt = newStatus === COMPLAINT_STATUS.RESOLVED ? new Date() : undefined;
    const updated = await this.repo.updateStatusWithHistory({
      id,
      previousStatus,
      newStatus,
      updatedById: user.id,
      notes,
      resolvedAt,
    });
    if (this.notificationService && typeof this.notificationService.notifyComplaintStatusChanged === 'function') {
      void this.notificationService.notifyComplaintStatusChanged({
        complaint: updated?.complaint || complaint,
        previousStatus,
        newStatus,
        updatedById: user.id,
      });
    }
    return updated;
  }

  async assignComplaint(id, { departmentId, assignedToId, reason }, user) {
    if (user.role !== ROLES.SUPER_ADMIN && user.role !== ROLES.DEPARTMENT_ADMIN) {
      throw new AuthorizationError('Only department administrators or super administrators can assign complaints.');
    }
    const complaint = await this.repo.findById(id);
    if (!complaint) throw new NotFoundError('Complaint not found.');

    const updated = await this.repo.assignComplaint({
      id,
      departmentId,
      assignedToId,
      assignedById: user.id,
      reason,
    });
    if (this.notificationService && typeof this.notificationService.notifyComplaintAssigned === 'function') {
      void this.notificationService.notifyComplaintAssigned({
        complaint: updated,
        departmentId,
        assignedToId,
        previousDepartmentId: complaint.departmentId,
      });
    }
    return updated;
  }
}

module.exports = new ComplaintService();
module.exports.ComplaintService = ComplaintService;
module.exports.ALLOWED_TRANSITIONS = ALLOWED_TRANSITIONS;
