import "server-only";
import { eq, and, count, sql, gt } from "drizzle-orm";
import {
  BaseRepository,
  type PaginationOptions,
  type PaginatedResult,
} from "./base.repository";
import {
  announcements,
  type AnnouncementSelect,
  type AnnouncementInsert,
} from "@/db/schema";
import { db } from "@/db/connection";
import { NotFoundError } from "@/lib/utils/errors";
import type { ListAnnouncementsQuery } from "@/lib/validation/schemas";

export class AnnouncementsRepository extends BaseRepository<
  AnnouncementSelect,
  AnnouncementInsert
> {
  constructor() {
    super(db);
  }

  async findById(id: string): Promise<AnnouncementSelect | null> {
    const [row] = await this.db
      .select()
      .from(announcements)
      .where(eq(announcements.id, id))
      .limit(1);
    return row ?? null;
  }

  async findByIdOrThrow(id: string): Promise<AnnouncementSelect> {
    const row = await this.findById(id);
    if (!row) throw new NotFoundError("Announcement");
    return row;
  }

  async findAll(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<AnnouncementSelect>> {
    const { page = 1, limit = 20 } = options;
    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(announcements)
        .orderBy(sql`${announcements.publishedAt} desc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(announcements),
    ]);
    return { data: rows, total: Number(total), page, limit };
  }

  async findFiltered(
    query: ListAnnouncementsQuery
  ): Promise<PaginatedResult<AnnouncementSelect>> {
    const { page = 1, limit = 20, priority, department } = query;

    const conditions = [];
    if (priority) conditions.push(eq(announcements.priority, priority));
    if (department) conditions.push(eq(announcements.department, department));

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(announcements)
        .where(where)
        .orderBy(sql`${announcements.publishedAt} desc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(announcements).where(where),
    ]);

    return { data: rows, total: Number(total), page, limit };
  }

  /** Returns only non-expired announcements */
  async findActive(
    options: PaginationOptions = {}
  ): Promise<PaginatedResult<AnnouncementSelect>> {
    const { page = 1, limit = 20 } = options;
    const now = new Date();
    const where = gt(announcements.expiresAt, now);

    const [rows, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(announcements)
        .where(where)
        .orderBy(sql`${announcements.publishedAt} desc`)
        .limit(limit)
        .offset(this.offset(page, limit)),
      this.db.select({ value: count() }).from(announcements).where(where),
    ]);

    return { data: rows, total: Number(total), page, limit };
  }

  async create(data: AnnouncementInsert): Promise<AnnouncementSelect> {
    const [created] = await this.db
      .insert(announcements)
      .values(data)
      .returning();
    return created;
  }

  async update(
    id: string,
    data: Partial<AnnouncementInsert>
  ): Promise<AnnouncementSelect | null> {
    const [updated] = await this.db
      .update(announcements)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(announcements.id, id))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db
      .delete(announcements)
      .where(eq(announcements.id, id))
      .returning({ id: announcements.id });
    return result.length > 0;
  }

  async incrementViewCount(id: string): Promise<void> {
    await this.db
      .update(announcements)
      .set({ viewCount: sql`${announcements.viewCount} + 1` })
      .where(eq(announcements.id, id));
  }
}

export const announcementsRepository = new AnnouncementsRepository();
