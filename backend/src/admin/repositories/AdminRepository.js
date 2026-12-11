'use strict';

const { eq, and, isNull, desc, ilike, or, sql } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const {
  users,
  departments,
  departmentMembers,
  complaints,
  complaintUpdates,
} = require('../../database/schema');
const ComplaintRepository = require('../../complaints/repositories/ComplaintRepository');

const safeUserColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  isVerified: users.isVerified,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

const AdminRepository = {
  async getOverview() {
    const db = DatabaseManager.getDb();

    const [userRoleCounts, deptCountRows, complaintStatusCounts, complaintSeverityCounts] =
      await Promise.all([
        db
          .select({
            role: users.role,
            count: sql`count(*)::int`,
          })
          .from(users)
          .groupBy(users.role),
        db
          .select({ count: sql`count(*)::int` })
          .from(departments),
        db
          .select({
            status: complaints.status,
            count: sql`count(*)::int`,
          })
          .from(complaints)
          .where(isNull(complaints.deletedAt))
          .groupBy(complaints.status),
        db
          .select({
            severity: complaints.severity,
            count: sql`count(*)::int`,
          })
          .from(complaints)
          .where(isNull(complaints.deletedAt))
          .groupBy(complaints.severity),
      ]);

    const usersByRole = {};
    let totalUsers = 0;
    for (const row of userRoleCounts) {
      usersByRole[row.role] = row.count;
      totalUsers += row.count;
    }

    const complaintsByStatus = {
      pending: 0,
      in_progress: 0,
      resolved: 0,
      rejected: 0,
      closed: 0,
    };
    let totalComplaints = 0;
    for (const row of complaintStatusCounts) {
      complaintsByStatus[row.status] = row.count;
      totalComplaints += row.count;
    }

    const complaintsBySeverity = {};
    for (const row of complaintSeverityCounts) {
      complaintsBySeverity[row.severity] = row.count;
    }

    return {
      totalUsers,
      usersByRole,
      totalDepartments: deptCountRows[0]?.count ?? 0,
      totalComplaints,
      complaintsByStatus,
      complaintsBySeverity,
    };
  },

  async findUsers({ page = 1, limit = 20, role, search } = {}) {
    const db = DatabaseManager.getDb();
    const conditions = [];
    if (role) {
      conditions.push(eq(users.role, role));
    }
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern)));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;

    const [items, countRows] = await Promise.all([
      db
        .select(safeUserColumns)
        .from(users)
        .where(whereClause)
        .orderBy(desc(users.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql`count(*)::int` })
        .from(users)
        .where(whereClause),
    ]);

    const total = countRows[0]?.total ?? 0;
    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async findUserById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select(safeUserColumns)
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    const user = rows[0] || null;
    if (!user) return null;

    const memberships = await db
      .select({
        departmentId: departments.id,
        departmentName: departments.name,
        memberRole: departmentMembers.role,
        joinedAt: departmentMembers.joinedAt,
      })
      .from(departmentMembers)
      .innerJoin(departments, eq(departmentMembers.departmentId, departments.id))
      .where(eq(departmentMembers.userId, id));

    return {
      ...user,
      departments: memberships,
    };
  },

  async updateUserRole(id, role) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning(safeUserColumns);

    return rows[0] || null;
  },

  async findDepartments() {
    const db = DatabaseManager.getDb();
    const [deptRows, memberCounts, complaintCounts] = await Promise.all([
      db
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
        .orderBy(departments.name),
      db
        .select({
          departmentId: departmentMembers.departmentId,
          count: sql`count(*)::int`,
        })
        .from(departmentMembers)
        .groupBy(departmentMembers.departmentId),
      db
        .select({
          departmentId: complaints.departmentId,
          status: complaints.status,
          count: sql`count(*)::int`,
        })
        .from(complaints)
        .where(isNull(complaints.deletedAt))
        .groupBy(complaints.departmentId, complaints.status),
    ]);

    const membersByDept = new Map();
    for (const row of memberCounts) {
      membersByDept.set(row.departmentId, row.count);
    }

    const statsByDept = new Map();
    for (const row of complaintCounts) {
      if (!row.departmentId) continue;
      if (!statsByDept.has(row.departmentId)) {
        statsByDept.set(row.departmentId, { total: 0, pending: 0, in_progress: 0, resolved: 0 });
      }
      const entry = statsByDept.get(row.departmentId);
      entry.total += row.count;
      if (entry[row.status] !== undefined) entry[row.status] += row.count;
    }

    return deptRows.map((d) => ({
      ...d,
      memberCount: membersByDept.get(d.id) || 0,
      stats: statsByDept.get(d.id) || { total: 0, pending: 0, in_progress: 0, resolved: 0 },
    }));
  },

  async findDepartmentById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        id: departments.id,
        name: departments.name,
        description: departments.description,
        headId: departments.headId,
        createdAt: departments.createdAt,
        updatedAt: departments.updatedAt,
      })
      .from(departments)
      .where(eq(departments.id, id))
      .limit(1);

    return rows[0] || null;
  },

  async createDepartment({ name, description = null, headId = null }) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .insert(departments)
      .values({ name, description, headId })
      .returning();

    return rows[0];
  },

  async updateDepartment(id, updates) {
    const db = DatabaseManager.getDb();
    const payload = { updatedAt: new Date() };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.description !== undefined) payload.description = updates.description;
    if (updates.headId !== undefined) payload.headId = updates.headId;

    const rows = await db
      .update(departments)
      .set(payload)
      .where(eq(departments.id, id))
      .returning();

    return rows[0] || null;
  },

  async findComplaints(filters) {
    return ComplaintRepository.findAll(filters);
  },

  async findActivity({ page = 1, limit = 30 } = {}) {
    const db = DatabaseManager.getDb();
    const offset = (page - 1) * limit;

    const [items, countRows] = await Promise.all([
      db
        .select({
          id: complaintUpdates.id,
          complaintId: complaintUpdates.complaintId,
          complaintTitle: complaints.title,
          eventType: complaintUpdates.eventType,
          visibility: complaintUpdates.visibility,
          previousStatus: complaintUpdates.previousStatus,
          status: complaintUpdates.status,
          message: complaintUpdates.message,
          actorId: complaintUpdates.updatedById,
          actorName: users.name,
          actorRole: users.role,
          createdAt: complaintUpdates.createdAt,
        })
        .from(complaintUpdates)
        .leftJoin(users, eq(complaintUpdates.updatedById, users.id))
        .leftJoin(complaints, eq(complaintUpdates.complaintId, complaints.id))
        .orderBy(desc(complaintUpdates.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql`count(*)::int` })
        .from(complaintUpdates),
    ]);

    const total = countRows[0]?.total ?? 0;
    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },
};

module.exports = AdminRepository;
