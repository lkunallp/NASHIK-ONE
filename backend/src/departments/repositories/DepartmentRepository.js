'use strict';

const { eq, and, isNull, desc, sql } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const {
  departments,
  departmentMembers,
  users,
  complaints,
  complaintUpdates,
  complaintAssignments,
} = require('../../database/schema');

const DepartmentRepository = {
  async findAll() {
    const db = DatabaseManager.getDb();
    const deptRows = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        headId: departments.headId,
        headName: users.name,
        createdAt: departments.createdAt,
        updatedAt: departments.updatedAt,
      })
      .from(departments)
      .leftJoin(users, eq(departments.headId, users.id))
      .orderBy(departments.name);

    const counts = await db
      .select({
        departmentId: complaints.departmentId,
        status: complaints.status,
        count: sql`count(*)::int`,
      })
      .from(complaints)
      .where(isNull(complaints.deletedAt))
      .groupBy(complaints.departmentId, complaints.status);

    const byDept = new Map();
    for (const c of counts) {
      if (!c.departmentId) continue;
      if (!byDept.has(c.departmentId)) {
        byDept.set(c.departmentId, { total: 0, pending: 0, in_progress: 0, resolved: 0 });
      }
      const entry = byDept.get(c.departmentId);
      entry.total += c.count;
      if (entry[c.status] !== undefined) entry[c.status] += c.count;
    }

    return deptRows.map((d) => ({
      ...d,
      stats: byDept.get(d.id) || { total: 0, pending: 0, in_progress: 0, resolved: 0 },
    }));
  },

  async findById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        headId: departments.headId,
        headName: users.name,
        createdAt: departments.createdAt,
        updatedAt: departments.updatedAt,
      })
      .from(departments)
      .leftJoin(users, eq(departments.headId, users.id))
      .where(eq(departments.id, id))
      .limit(1);
    return rows[0] || null;
  },

  async findUserDepartments(userId) {
    const db = DatabaseManager.getDb();
    const memberRows = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        memberRole: departmentMembers.role,
      })
      .from(departmentMembers)
      .innerJoin(departments, eq(departmentMembers.departmentId, departments.id))
      .where(eq(departmentMembers.userId, userId));

    const headRows = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
      })
      .from(departments)
      .where(eq(departments.headId, userId));

    const map = new Map();
    for (const r of memberRows) map.set(r.id, r);
    for (const r of headRows) {
      if (!map.has(r.id)) map.set(r.id, { ...r, memberRole: 'head' });
    }
    return Array.from(map.values());
  },

  async findMembers(departmentId) {
    const db = DatabaseManager.getDb();
    return db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        userRole: users.role,
        memberRole: departmentMembers.role,
        ward: users.ward,
        joinedAt: departmentMembers.createdAt,
      })
      .from(departmentMembers)
      .innerJoin(users, eq(departmentMembers.userId, users.id))
      .where(eq(departmentMembers.departmentId, departmentId));
  },

  async getStats(departmentId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        status: complaints.status,
        count: sql`count(*)::int`,
      })
      .from(complaints)
      .where(and(eq(complaints.departmentId, departmentId), isNull(complaints.deletedAt)))
      .groupBy(complaints.status);

    const stats = { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, closed: 0 };
    for (const r of rows) {
      stats[r.status] = r.count;
      stats.total += r.count;
    }
    return stats;
  },

  async getPerformance(departmentId) {
    const db = DatabaseManager.getDb();
    const stats = await this.getStats(departmentId);
    const avgRows = await db
      .select({
        avgHours: sql`COALESCE(AVG(EXTRACT(EPOCH FROM (${complaints.resolvedAt} - ${complaints.createdAt})) / 3600.0), 0)::float`,
      })
      .from(complaints)
      .where(
        and(
          eq(complaints.departmentId, departmentId),
          eq(complaints.status, 'resolved'),
          isNull(complaints.deletedAt)
        )
      );

    const resolutionRate = stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0;
    return {
      ...stats,
      resolutionRate,
      avgResolutionHours: Number((avgRows[0]?.avgHours || 0).toFixed(2)),
    };
  },

  async findAssignments(complaintId) {
    const db = DatabaseManager.getDb();
    return db
      .select({
        id: complaintAssignments.id,
        complaintId: complaintAssignments.complaintId,
        departmentId: complaintAssignments.departmentId,
        operatorId: complaintAssignments.operatorId,
        assignedById: complaintAssignments.assignedById,
        assignmentType: complaintAssignments.assignmentType,
        assignedReason: complaintAssignments.assignedReason,
        createdAt: complaintAssignments.createdAt,
      })
      .from(complaintAssignments)
      .where(eq(complaintAssignments.complaintId, complaintId))
      .orderBy(desc(complaintAssignments.createdAt));
  },

  async addInternalNote({ complaintId, userId, message, currentStatus }) {
    const db = DatabaseManager.getDb();
    const [note] = await db
      .insert(complaintUpdates)
      .values({
        complaintId,
        eventType: 'INTERNAL_NOTE',
        visibility: 'STAFF',
        message,
        previousStatus: currentStatus,
        status: currentStatus,
        updatedById: userId,
      })
      .returning();
    return note;
  },
};

module.exports = DepartmentRepository;
