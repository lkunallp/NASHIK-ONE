import "server-only";
import { BaseService } from "./base.service";
import { announcementsRepository } from "@/server/repositories/announcements.repository";
import type { AnnouncementSelect, AnnouncementInsert } from "@/db/schema";
import type {
  CreateAnnouncementPayload,
  ListAnnouncementsQuery,
} from "@/lib/validation/schemas";
import type { PaginatedResult } from "@/server/repositories/base.repository";

/**
 * AnnouncementsService
 *
 * Manages NMC public notices and city alerts.
 * Sprint 3 will add push notification dispatch on create.
 */
export class AnnouncementsService extends BaseService<
  AnnouncementSelect,
  AnnouncementInsert
> {
  constructor() {
    super(announcementsRepository, "AnnouncementsService");
  }

  async list(
    query: ListAnnouncementsQuery
  ): Promise<PaginatedResult<AnnouncementSelect>> {
    this.log.debug("list", query);
    return announcementsRepository.findFiltered(query);
  }

  async listActive(
    page = 1,
    limit = 20
  ): Promise<PaginatedResult<AnnouncementSelect>> {
    return announcementsRepository.findActive({ page, limit });
  }

  async getById(id: string): Promise<AnnouncementSelect | null> {
    const row = await announcementsRepository.findById(id);
    if (row) {
      // Fire-and-forget view count increment
      announcementsRepository.incrementViewCount(id).catch(() => null);
    }
    return row;
  }

  /**
   * Creates a new announcement. Requires department_staff or admin role
   * (enforced at action boundary via requirePermission).
   */
  async create(
    publishedById: string,
    payload: CreateAnnouncementPayload
  ): Promise<AnnouncementSelect> {
    this.log.info("create announcement", { publishedById, priority: payload.priority });

    return announcementsRepository.create({
      title: payload.title,
      body: payload.body,
      department: payload.department,
      priority: payload.priority,
      tags: payload.tags ?? [],
      publishedById,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
    });
  }

  async delete(id: string): Promise<boolean> {
    this.log.info("delete announcement", { id });
    return announcementsRepository.delete(id);
  }
}

export const announcementsService = new AnnouncementsService();
