'use strict';

const { eq, desc, sql } = require('drizzle-orm');
const DatabaseManager = require('../../database/connection');
const { complaintAiAnalysis, departments, users } = require('../../database/schema');

const ComplaintAIRepository = {
  async findLatestByComplaintId(complaintId) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .select({
        id: complaintAiAnalysis.id,
        complaintId: complaintAiAnalysis.complaintId,
        provider: complaintAiAnalysis.provider,
        model: complaintAiAnalysis.model,
        summary: complaintAiAnalysis.summary,
        category: complaintAiAnalysis.category,
        subcategory: complaintAiAnalysis.subcategory,
        priority: complaintAiAnalysis.priority,
        severity: complaintAiAnalysis.severity,
        department: complaintAiAnalysis.department,
        recommendedDepartmentId: complaintAiAnalysis.recommendedDepartmentId,
        confidence: complaintAiAnalysis.confidence,
        reasoning: complaintAiAnalysis.reasoning,
        recommendedAction: complaintAiAnalysis.recommendedAction,
        requiresHumanReview: complaintAiAnalysis.requiresHumanReview,
        processingStatus: complaintAiAnalysis.processingStatus,
        reviewStatus: complaintAiAnalysis.reviewStatus,
        reviewedById: complaintAiAnalysis.reviewedById,
        reviewedByName: users.name,
        reviewedCategory: complaintAiAnalysis.reviewedCategory,
        reviewedSeverity: complaintAiAnalysis.reviewedSeverity,
        reviewedDepartmentId: complaintAiAnalysis.reviewedDepartmentId,
        reviewNotes: complaintAiAnalysis.reviewNotes,
        reviewedAt: complaintAiAnalysis.reviewedAt,
        processingTime: complaintAiAnalysis.processingTime,
        createdAt: complaintAiAnalysis.createdAt,
        updatedAt: complaintAiAnalysis.updatedAt,
      })
      .from(complaintAiAnalysis)
      .leftJoin(users, eq(complaintAiAnalysis.reviewedById, users.id))
      .where(eq(complaintAiAnalysis.complaintId, complaintId))
      .orderBy(desc(complaintAiAnalysis.createdAt))
      .limit(1);

    const row = rows[0] || null;
    if (!row) return null;

    if (row.reviewedDepartmentId) {
      const deptRows = await db
        .select({ name: departments.name })
        .from(departments)
        .where(eq(departments.id, row.reviewedDepartmentId))
        .limit(1);
      row.reviewedDepartmentName = deptRows[0]?.name || null;
    } else {
      row.reviewedDepartmentName = null;
    }

    return row;
  },

  async createAnalysis(data) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .insert(complaintAiAnalysis)
      .values({
        complaintId: data.complaintId,
        provider: data.provider,
        model: data.model || null,
        summary: data.summary,
        category: data.category,
        subcategory: data.subcategory || null,
        priority: data.priority,
        severity: data.severity,
        department: data.recommendedDepartmentName || null,
        recommendedDepartmentId: data.recommendedDepartmentId || null,
        confidence: data.confidence,
        reasoning: data.reasoning,
        recommendedAction: data.recommendedAction,
        requiresHumanReview: Boolean(data.requiresHumanReview),
        processingStatus: data.processingStatus || 'completed',
        reviewStatus: 'pending',
        processingTime: data.processingTime || null,
      })
      .returning();

    return rows[0];
  },

  async updateReview(analysisId, reviewData) {
    const db = DatabaseManager.getDb();
    const rows = await db
      .update(complaintAiAnalysis)
      .set({
        reviewStatus: reviewData.reviewStatus,
        reviewedById: reviewData.reviewedById,
        reviewedCategory: reviewData.reviewedCategory ?? null,
        reviewedSeverity: reviewData.reviewedSeverity ?? null,
        reviewedDepartmentId: reviewData.reviewedDepartmentId ?? null,
        reviewNotes: reviewData.reviewNotes ?? null,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(complaintAiAnalysis.id, analysisId))
      .returning();

    return rows[0] || null;
  },

  async getAdminStats() {
    const db = DatabaseManager.getDb();
    const [totalRows, sevRows, catRows, reviewRows, statusRows] = await Promise.all([
      db.select({ count: sql`count(*)::int` }).from(complaintAiAnalysis),
      db
        .select({ severity: complaintAiAnalysis.severity, count: sql`count(*)::int` })
        .from(complaintAiAnalysis)
        .groupBy(complaintAiAnalysis.severity),
      db
        .select({ category: complaintAiAnalysis.category, count: sql`count(*)::int` })
        .from(complaintAiAnalysis)
        .groupBy(complaintAiAnalysis.category),
      db
        .select({ reviewStatus: complaintAiAnalysis.reviewStatus, count: sql`count(*)::int` })
        .from(complaintAiAnalysis)
        .groupBy(complaintAiAnalysis.reviewStatus),
      db
        .select({ processingStatus: complaintAiAnalysis.processingStatus, count: sql`count(*)::int` })
        .from(complaintAiAnalysis)
        .groupBy(complaintAiAnalysis.processingStatus),
    ]);

    const severityDistribution = {};
    for (const r of sevRows) {
      if (r.severity) severityDistribution[r.severity] = r.count;
    }

    const categoryDistribution = {};
    for (const r of catRows) {
      if (r.category) categoryDistribution[r.category] = r.count;
    }

    const reviewStatusCounts = {};
    for (const r of reviewRows) {
      if (r.reviewStatus) reviewStatusCounts[r.reviewStatus] = r.count;
    }

    const processingStatusCounts = {};
    for (const r of statusRows) {
      if (r.processingStatus) processingStatusCounts[r.processingStatus] = r.count;
    }

    return {
      totalAnalyses: totalRows[0]?.count ?? 0,
      humanReviewPending: reviewStatusCounts.pending ?? 0,
      severityDistribution,
      categoryDistribution,
      reviewStatusCounts,
      processingStatusCounts,
    };
  },
};

module.exports = ComplaintAIRepository;
