'use strict';

const { ROLES } = require('../../constants/roles');
const AuthorizationError = require('../../errors/AuthorizationError');
const NotFoundError = require('../../errors/NotFoundError');
const DefaultDepartmentRepository = require('../repositories/DepartmentRepository');
const DefaultComplaintRepository = require('../../complaints/repositories/ComplaintRepository');

class DepartmentService {
  constructor(deptRepo = DefaultDepartmentRepository, complaintRepo = DefaultComplaintRepository) {
    this.deptRepo = deptRepo;
    this.complaintRepo = complaintRepo;
  }

  _isDeptRole(role) {
    return role === ROLES.DEPARTMENT_OPERATOR || role === ROLES.DEPARTMENT_ADMIN;
  }

  async _assertDeptAccess(departmentId, user) {
    if (user.role === ROLES.SUPER_ADMIN) return;
    if (!this._isDeptRole(user.role)) {
      throw new AuthorizationError('Department access requires operator, department admin, or super admin role.');
    }
    const memberships = await this.deptRepo.findUserDepartments(user.id);
    if (!memberships.some((m) => m.id === departmentId)) {
      throw new AuthorizationError('You are not authorized to access another department.');
    }
  }

  async listDepartments(user) {
    if (user.role === ROLES.SUPER_ADMIN) {
      return this.deptRepo.findAll();
    }
    if (this._isDeptRole(user.role)) {
      return this.deptRepo.findUserDepartments(user.id);
    }
    throw new AuthorizationError('Citizens and tourists cannot access department management views.');
  }

  async getMyDepartments(user) {
    if (!this._isDeptRole(user.role) && user.role !== ROLES.SUPER_ADMIN) {
      throw new AuthorizationError('Only department staff or super admins have department memberships.');
    }
    return this.deptRepo.findUserDepartments(user.id);
  }

  async getDepartmentById(id, user) {
    await this._assertDeptAccess(id, user);
    const dept = await this.deptRepo.findById(id);
    if (!dept) throw new NotFoundError('Department not found.');
    return dept;
  }

  async getDepartmentMembers(id, user) {
    await this._assertDeptAccess(id, user);
    const dept = await this.deptRepo.findById(id);
    if (!dept) throw new NotFoundError('Department not found.');
    return this.deptRepo.findMembers(id);
  }

  async getDepartmentStats(id, user) {
    await this._assertDeptAccess(id, user);
    const dept = await this.deptRepo.findById(id);
    if (!dept) throw new NotFoundError('Department not found.');
    return this.deptRepo.getStats(id);
  }

  async getDepartmentPerformance(id, user) {
    await this._assertDeptAccess(id, user);
    const dept = await this.deptRepo.findById(id);
    if (!dept) throw new NotFoundError('Department not found.');
    return this.deptRepo.getPerformance(id);
  }

  async getDepartmentComplaints(id, query, user) {
    await this._assertDeptAccess(id, user);
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 10));
    return this.complaintRepo.findAll({
      page,
      limit,
      departmentId: id,
      status: query.status || undefined,
      category: query.category || undefined,
      search: query.search ? String(query.search).trim() : undefined,
    });
  }

  async addInternalNote(departmentId, complaintId, { message }, user) {
    await this._assertDeptAccess(departmentId, user);
    const complaint = await this.complaintRepo.findById(complaintId);
    if (!complaint || (user.role !== ROLES.SUPER_ADMIN && complaint.departmentId !== departmentId)) {
      throw new NotFoundError('Complaint not found in this department.');
    }
    return this.deptRepo.addInternalNote({
      complaintId,
      userId: user.id,
      message,
      currentStatus: complaint.status,
    });
  }

  async getAssignmentHistory(departmentId, complaintId, user) {
    await this._assertDeptAccess(departmentId, user);
    const complaint = await this.complaintRepo.findById(complaintId);
    if (!complaint || (user.role !== ROLES.SUPER_ADMIN && complaint.departmentId !== departmentId)) {
      throw new NotFoundError('Complaint not found in this department.');
    }
    return this.deptRepo.findAssignments(complaintId);
  }
}

module.exports = new DepartmentService();
module.exports.DepartmentService = DepartmentService;
