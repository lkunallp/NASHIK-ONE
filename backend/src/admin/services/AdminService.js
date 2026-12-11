'use strict';

const ValidationError = require('../../errors/ValidationError');
const NotFoundError = require('../../errors/NotFoundError');
const ConflictError = require('../../errors/ConflictError');
const { ROLES } = require('../../constants/roles');
const AdminRepository = require('../repositories/AdminRepository');

const AdminService = {
  async getOverview() {
    return AdminRepository.getOverview();
  },

  async listUsers(query) {
    return AdminRepository.findUsers(query);
  },

  async getUserById(id) {
    const user = await AdminRepository.findUserById(id);
    if (!user) {
      throw new NotFoundError('User not found.');
    }
    return user;
  },

  async updateUserRole(id, { role }, actorUser) {
    if (actorUser && id === actorUser.id && role !== ROLES.SUPER_ADMIN) {
      throw new ValidationError('You cannot demote your own super_admin account.');
    }

    const updated = await AdminRepository.updateUserRole(id, role);
    if (!updated) {
      throw new NotFoundError('User not found.');
    }
    return updated;
  },

  async listDepartments() {
    return AdminRepository.findDepartments();
  },

  async createDepartment({ name, description, headId }) {
    if (headId) {
      const headUser = await AdminRepository.findUserById(headId);
      if (!headUser) {
        throw new NotFoundError('Specified department head user not found.');
      }
    }

    try {
      return await AdminRepository.createDepartment({ name, description, headId });
    } catch (err) {
      if (err && (err.code === '23505' || err.cause?.code === '23505')) {
        throw new ConflictError(`Department "${name}" already exists.`);
      }
      throw err;
    }
  },

  async updateDepartment(id, updates) {
    const existing = await AdminRepository.findDepartmentById(id);
    if (!existing) {
      throw new NotFoundError('Department not found.');
    }

    if (updates.headId) {
      const headUser = await AdminRepository.findUserById(updates.headId);
      if (!headUser) {
        throw new NotFoundError('Specified department head user not found.');
      }
    }

    try {
      return await AdminRepository.updateDepartment(id, updates);
    } catch (err) {
      if (err && (err.code === '23505' || err.cause?.code === '23505')) {
        throw new ConflictError(`Department "${updates.name}" already exists.`);
      }
      throw err;
    }
  },

  async listComplaints(query = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
    return AdminRepository.findComplaints({
      page,
      limit,
      status: query.status || undefined,
      category: query.category || undefined,
      departmentId: query.departmentId || undefined,
      search: query.search || undefined,
    });
  },

  async getActivity(query) {
    return AdminRepository.findActivity(query);
  },
};

module.exports = AdminService;
