'use strict';

const { eq, and, or, ilike, isNull, desc, asc, sql } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const {
  complaints,
  complaintUpdates,
  complaintAssignments,
  departments,
  departmentMembers,
  users,
} = require('../../database/schema');

const ComplaintRepository = {
  /**
   * Creates a complaint and its initial STATUS_CHANGE timeline event atomically.
   */
  async createWithHistory(data, actorId) {
    return DatabaseManager.transaction(async (tx) => {
      const [created] = await tx
        .insert(complaints)
        .values({
          title: data.title,
          description: data.description,
          category: data.category,
          subCategory: data.subCategory || null,
          status: 'pending',
          ward: data.ward,
          address: data.address,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
          submittedById: actorId,
          departmentId: data.departmentId || null,
          severity: data.severity || 'medium',
          priority: data.priority || 'medium',
        })
        .returning();

      await tx.insert(complaintUpdates).values({
        complaintId: created.id,
        eventType: 'STATUS_CHANGE',
        visibility: 'PUBLIC',
        message: 'Complaint registered and queued for triage.',
        previousStatus: null,
        status: 'pending',
        updatedById: actorId,
      });

      return created;
    });
  },

  /**
   * Lists complaints with pagination and optional filters.
   */
  async findAll({ page = 1, limit = 10, status, category, departmentId, submittedById, search }) {
    const db = DatabaseManager.getDb();
    const conditions = [isNull(complaints.deletedAt)];

    if (status) conditions.push(eq(complaints.status, status));
    if (category) conditions.push(eq(complaints.category, category));
    if (departmentId) conditions.push(eq(complaints.departmentId, departmentId));
    if (submittedById) conditions.push(eq(complaints.submittedById, submittedById));
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(complaints.title, pattern),
          ilike(complaints.ward, pattern),
          ilike(complaints.address, pattern)
        )
      );
    }

    const whereClause = and(...conditions);
    const offset = (page - 1) * limit;

    const [items, countRows] = await Promise.all([
      db
        .select({
          id: complaints.id,
          title: complaints.title,
          description: complaints.description,
          category: complaints.category,
          subCategory: complaints.subCategory,
          status: complaints.status,
          ward: complaints.ward,
          address: complaints.address,
          lat: complaints.lat,
          lng: complaints.lng,
          severity: complaints.severity,
          priority: complaints.priority,
          submittedById: complaints.submittedById,
          departmentId: complaints.departmentId,
          departmentName: departments.name,
          assignedToId: complaints.assignedToId,
          resolvedAt: complaints.resolvedAt,
          createdAt: complaints.createdAt,
          updatedAt: complaints.updatedAt,
        })
        .from(complaints)
        .leftJoin(departments, eq(complaints.departmentId, departments.id))
        .where(whereClause)
        .orderBy(desc(complaints.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql`count(*)::int` })
        .from(complaints)
        .where(whereClause),
    ]);

    const total = countRows[0]?.count || 0;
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

  async findById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        id: complaints.id,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        subCategory: complaints.subCategory,
        status: complaints.status,
        ward: complaints.ward,
        address: complaints.address,
        lat: complaints.lat,
        lng: complaints.lng,
        imageUrls: complaints.imageUrls,
        severity: complaints.severity,
        priority: complaints.priority,
        submittedById: complaints.submittedById,
        departmentId: complaints.departmentId,
        departmentName: departments.name,
        assignedToId: complaints.assignedToId,
        resolvedAt: complaints.resolvedAt,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .leftJoin(departments, eq(complaints.departmentId, departments.id))
      .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
      .limit(1);

    return rows[0] || null;
  },

  async findTimeline(complaintId) {
    const db = DatabaseManager.getDb();
    return db
      .select({
        id: complaintUpdates.id,
        complaintId: complaintUpdates.complaintId,
        eventType: complaintUpdates.eventType,
        visibility: complaintUpdates.visibility,
        message: complaintUpdates.message,
        previousStatus: complaintUpdates.previousStatus,
        status: complaintUpdates.status,
        updatedById: complaintUpdates.updatedById,
        updatedByName: users.name,
        createdAt: complaintUpdates.createdAt,
      })
      .from(complaintUpdates)
      .leftJoin(users, eq(complaintUpdates.updatedById, users.id))
      .where(eq(complaintUpdates.complaintId, complaintId))
      .orderBy(asc(complaintUpdates.createdAt));
  },

  async updateDetails(id, patch) {
    const db = DatabaseManager.getDb();
    const [updated] = await db
      .update(complaints)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
      .returning();
    return updated || null;
  },

  async updateStatusWithHistory({ id, previousStatus, newStatus, updatedById, notes, resolvedAt }) {
    return DatabaseManager.transaction(async (tx) => {
      const [updated] = await tx
        .update(complaints)
        .set({
          status: newStatus,
          resolvedAt: resolvedAt !== undefined ? resolvedAt : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
        .returning();

      const [event] = await tx
        .insert(complaintUpdates)
        .values({
          complaintId: id,
          eventType: 'STATUS_CHANGE',
          visibility: 'PUBLIC',
          message: notes || `Status changed from ${previousStatus} to ${newStatus}.`,
          previousStatus,
          status: newStatus,
          updatedById,
        })
        .returning();

      return { complaint: updated, event };
    });
  },

  async assignComplaint({ id, departmentId, assignedToId, assignedById, reason }) {
    return DatabaseManager.transaction(async (tx) => {
      const [updated] = await tx
        .update(complaints)
        .set({
          departmentId: departmentId !== undefined ? departmentId : undefined,
          assignedToId: assignedToId !== undefined ? assignedToId : undefined,
          updatedAt: new Date(),
        })
        .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
        .returning();

      await tx.insert(complaintAssignments).values({
        complaintId: id,
        departmentId: departmentId || null,
        operatorId: assignedToId || null,
        assignedById,
        assignmentType: 'MANUAL',
        assignedReason: reason || 'Department assignment updated',
      });

      await tx.insert(complaintUpdates).values({
        complaintId: id,
        eventType: 'SYSTEM_EVENT',
        visibility: 'PUBLIC',
        message: reason || 'Complaint assigned to municipal department.',
        previousStatus: updated.status,
        status: updated.status,
        updatedById: assignedById,
      });

      return updated;
    });
  },

  async getUserDepartmentIds(userId) {
    const db = DatabaseManager.getDb();
    const memberRows = await db
      .select({ departmentId: departmentMembers.departmentId })
      .from(departmentMembers)
      .where(eq(departmentMembers.userId, userId));
    const headRows = await db
      .select({ departmentId: departments.id })
      .from(departments)
      .where(eq(departments.headId, userId));

    const ids = new Set([
      ...memberRows.map((r) => r.departmentId),
      ...headRows.map((r) => r.departmentId),
    ]);
    return Array.from(ids);
  },

  async getStats({ submittedById, departmentId } = {}) {
    const db = DatabaseManager.getDb();
    const conditions = [isNull(complaints.deletedAt)];
    if (submittedById) conditions.push(eq(complaints.submittedById, submittedById));
    if (departmentId) conditions.push(eq(complaints.departmentId, departmentId));

    const rows = await db
      .select({
        status: complaints.status,
        count: sql`count(*)::int`,
      })
      .from(complaints)
      .where(and(...conditions))
      .groupBy(complaints.status);

    const stats = { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, closed: 0 };
    for (const r of rows) {
      stats[r.status] = r.count;
      stats.total += r.count;
    }
    return stats;
  },
};

module.exports = ComplaintRepository;
