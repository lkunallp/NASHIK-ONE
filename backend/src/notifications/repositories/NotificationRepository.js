'use strict';

const { eq, and, desc, sql, inArray } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const {
  notifications,
  notificationPreferences,
  users,
  departmentMembers,
} = require('../../database/schema');
const { ROLES } = require('../../constants/roles');

const DEFAULT_PREFS = {
  complaintUpdates: true,
  assignmentAlerts: true,
  aiCriticalAlerts: true,
  inAppEnabled: true,
  emailEnabled: false,
};

const NotificationRepository = {
  async findForUser(userId, { page = 1, limit = 20, unreadOnly = false, type } = {}) {
    const db = DatabaseManager.getDb();
    const conditions = [eq(notifications.userId, userId)];
    if (unreadOnly) conditions.push(eq(notifications.isRead, false));
    if (type) conditions.push(eq(notifications.type, type));

    const whereClause = and(...conditions);
    const offset = (page - 1) * limit;

    const [items, countRows] = await Promise.all([
      db
        .select()
        .from(notifications)
        .where(whereClause)
        .orderBy(desc(notifications.createdAt))
        .limit(limit)
        .offset(offset),
      db
        .select({ total: sql`count(*)::int` })
        .from(notifications)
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

  async countUnread(userId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({ count: sql`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return rows[0]?.count ?? 0;
  },

  async findById(id) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);
    return rows[0] || null;
  },

  async markRead(id, userId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return rows[0] || null;
  },

  async markAllRead(userId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)))
      .returning({ id: notifications.id });
    return rows.length;
  },

  async deleteForUser(id, userId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .delete(notifications)
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning({ id: notifications.id });
    return rows[0] || null;
  },

  async existsByDedupeKey(userId, dedupeKey) {
    if (!dedupeKey) return false;
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.dedupeKey, dedupeKey)))
      .limit(1);
    return rows.length > 0;
  },

  async createMany(records = []) {
    if (!records.length) return [];
    const db = DatabaseManager.getDb();
    return db.insert(notifications).values(records).returning();
  },

  async getPreferences(userId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);
    if (!rows[0]) {
      return { userId, ...DEFAULT_PREFS };
    }
    return rows[0];
  },

  async getPreferencesMap(userIds = []) {
    if (!userIds.length) return new Map();
    const db = DatabaseManager.getDb();
    const rows = await db
      .select()
      .from(notificationPreferences)
      .where(inArray(notificationPreferences.userId, userIds));
    return new Map(rows.map((r) => [r.userId, r]));
  },

  async upsertPreferences(userId, prefs) {
    const db = DatabaseManager.getDb();
    const existing = await db
      .select({ userId: notificationPreferences.userId })
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, userId))
      .limit(1);

    if (existing[0]) {
      const rows = await db
        .update(notificationPreferences)
        .set({ ...prefs, updatedAt: new Date() })
        .where(eq(notificationPreferences.userId, userId))
        .returning();
      return rows[0];
    }

    const rows = await db
      .insert(notificationPreferences)
      .values({ userId, ...DEFAULT_PREFS, ...prefs })
      .returning();
    return rows[0];
  },

  async findDepartmentStaffUserIds(departmentId, { adminsOnly = false } = {}) {
    if (!departmentId) return [];
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        userId: departmentMembers.userId,
        memberRole: departmentMembers.role,
        userRole: users.role,
      })
      .from(departmentMembers)
      .innerJoin(users, eq(departmentMembers.userId, users.id))
      .where(eq(departmentMembers.departmentId, departmentId));

    return rows
      .filter((r) =>
        adminsOnly
          ? r.memberRole === 'head' || r.userRole === ROLES.DEPARTMENT_ADMIN
          : true
      )
      .map((r) => r.userId);
  },

  async findSuperAdminUserIds() {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, ROLES.SUPER_ADMIN));
    return rows.map((r) => r.id);
  },

  async findUserEmails(userIds = []) {
    if (!userIds.length) return new Map();
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(inArray(users.id, userIds));
    return new Map(rows.map((r) => [r.id, r.email]));
  },
};

module.exports = NotificationRepository;
module.exports.DEFAULT_PREFS = DEFAULT_PREFS;
