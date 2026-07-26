import "server-only";
import { eq, and, count, sql, isNull } from "drizzle-orm";
import {
  BaseRepository,
  type PaginationOptions,
  type PaginatedResult,
} from "./base.repository";
import {
  complaints,
  complaintUpdates,
  complaintUpvotes,
  complaintAssignments,
  complaintVerifications,
  complaintAiAnalysis,
  type ComplaintSelect,
  type ComplaintInsert,
  type ComplaintUpdateInsert,
  type ComplaintUpdateSelect,
  type ComplaintAssignmentInsert,
  type ComplaintVerificationInsert,
  type ComplaintAiAnalysisInsert,
} from "@/db/schema";
import { db } from "@/db/connection";
import { NotFoundError } from "@/lib/utils/errors";
import type { ListComplaintsQuery } from "@/lib/validation/schemas";

export class ComplaintsRepository extends BaseRepository<
  ComplaintSelect,
  ComplaintInsert
> {
  constructor() {
    super(db);
  }

  async findById(id: string): Promise<ComplaintSelect | null> {
    const [row] = await this.db
      .select()
      .from(complaints)
      .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
      .limit(1);
    return row ?? null;
  }

  async findByIdOrThrow(id: string): Promise<ComplaintSelect> {
    const row = await this.findById(id);
    if (!row) throw new NotFoundError("Complaint");
    return row;
  }

  async findAll(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<ComplaintSelect>> {
    const { page = 1, limit = 20 } = options;
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(complaints)
        .where(isNull(complaints.deletedAt))
        .orderBy(sql`${complaints.createdAt} desc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db
        .select({ value: count() })
        .from(complaints)
        .where(isNull(complaints.deletedAt)),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async findFiltered(
    query: ListComplaintsQuery
  ): Promise<PaginatedResult<ComplaintSelect>> {
    const { page = 1, limit = 20, status, category, ward, userId } = query;

    const conditions = [isNull(complaints.deletedAt)];
    if (status) conditions.push(eq(complaints.status, status));
    if (category)
      conditions.push(
        eq(complaints.category, category as ComplaintSelect["category"])
      );
    if (ward) conditions.push(eq(complaints.ward, ward));
    if (userId) conditions.push(eq(complaints.submittedById, userId));

    const where = and(...conditions);

    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(complaints)
        .where(where)
        .orderBy(sql`${complaints.createdAt} desc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(complaints).where(where),
    ]);

    return { data: rows, total: Number(total), page, limit };
  }

  async findByUser(
    userId: string,
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<ComplaintSelect>> {
    return this.findFiltered({
      page: options.page ?? 1,
      limit: options.limit ?? 20,
      userId,
    });
  }

  async create(data: ComplaintInsert): Promise<ComplaintSelect> {
    const [created] = await this.db
      .insert(complaints)
      .values(data)
      .returning();
    return created;
  }

  async update(
    id: string,
    data: Partial<ComplaintInsert>
  ): Promise<ComplaintSelect | null> {
    const [updated] = await this.db
      .update(complaints)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(complaints.id, id), isNull(complaints.deletedAt)))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<boolean> {
    // Hard delete - usually we prefer soft delete for complaints
    const result = await this.db
      .delete(complaints)
      .where(eq(complaints.id, id))
      .returning({ id: complaints.id });
    return result.length > 0;
  }

  async softDelete(id: string): Promise<boolean> {
    const result = await this.db
      .update(complaints)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(complaints.id, id))
      .returning({ id: complaints.id });
    return result.length > 0;
  }

  // ─── Timeline / Unified Updates ──────────────────────────────────────────────

  async getTimeline(complaintId: string): Promise<ComplaintUpdateSelect[]> {
    return this.db
      .select()
      .from(complaintUpdates)
      .where(eq(complaintUpdates.complaintId, complaintId))
      .orderBy(complaintUpdates.createdAt);
  }

  async addEvent(
    data: ComplaintUpdateInsert
  ): Promise<ComplaintUpdateSelect> {
    const [event] = await this.db
      .insert(complaintUpdates)
      .values(data)
      .returning();
    return event;
  }

  // ─── Assignments ─────────────────────────────────────────────────────────────

  async addAssignment(data: ComplaintAssignmentInsert) {
    const [assignment] = await this.db
      .insert(complaintAssignments)
      .values(data)
      .returning();
    return assignment;
  }

  // ─── Verifications ───────────────────────────────────────────────────────────

  async addVerification(data: ComplaintVerificationInsert) {
    const [verification] = await this.db
      .insert(complaintVerifications)
      .values(data)
      .returning();
    return verification;
  }

  // ─── AI Analysis ─────────────────────────────────────────────────────────────

  async addAiAnalysis(data: ComplaintAiAnalysisInsert) {
    const [analysis] = await this.db
      .insert(complaintAiAnalysis)
      .values(data)
      .returning();
    return analysis;
  }

  // ─── Upvotes ─────────────────────────────────────────────────────────────────

  async hasUpvoted(complaintId: string, userId: string): Promise<boolean> {
    const [row] = await this.db
      .select()
      .from(complaintUpvotes)
      .where(
        and(
          eq(complaintUpvotes.complaintId, complaintId),
          eq(complaintUpvotes.userId, userId)
        )
      )
      .limit(1);
    return !!row;
  }

  async addUpvote(complaintId: string, userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(complaintUpvotes)
        .values({ complaintId, userId })
        .onConflictDoNothing();
      await tx
        .update(complaints)
        .set({ upvoteCount: sql`${complaints.upvoteCount} + 1` })
        .where(eq(complaints.id, complaintId));
    });
  }

  async removeUpvote(complaintId: string, userId: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .delete(complaintUpvotes)
        .where(
          and(
            eq(complaintUpvotes.complaintId, complaintId),
            eq(complaintUpvotes.userId, userId)
          )
        );
      await tx
        .update(complaints)
        .set({
          upvoteCount: sql`GREATEST(${complaints.upvoteCount} - 1, 0)`,
        })
        .where(eq(complaints.id, complaintId));
    });
  }
}

export const complaintsRepository = new ComplaintsRepository();
