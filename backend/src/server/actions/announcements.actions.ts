"use server";

import { announcementsService } from "@/server/services/announcements.service";
import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/roles";
import { validateSchema } from "@/lib/validation/validate";
import {
  createAnnouncementPayload,
  listAnnouncementsQuery,
  uuidParam,
} from "@/lib/validation/schemas";
import { ok, fromError, type ActionResult } from "@/lib/utils/response";
import type { AnnouncementSelect } from "@/db/schema";
import type { PaginatedResult } from "@/server/repositories/base.repository";

// ─── listAnnouncementsAction ──────────────────────────────────────────────────

export async function listAnnouncementsAction(
  input: unknown
): Promise<ActionResult<PaginatedResult<AnnouncementSelect>>> {
  try {
    const query = await validateSchema(listAnnouncementsQuery, input);
    const result = await announcementsService.list(query);
    return ok(result);
  } catch (err) {
    return fromError(err);
  }
}

// ─── getAnnouncementAction ────────────────────────────────────────────────────

export async function getAnnouncementAction(
  input: unknown
): Promise<ActionResult<AnnouncementSelect>> {
  try {
    const { id } = await validateSchema(uuidParam, input);
    const announcement = await announcementsService.getById(id);
    if (!announcement) return fromError(new Error("NOT_FOUND"));
    return ok(announcement);
  } catch (err) {
    return fromError(err);
  }
}

// ─── createAnnouncementAction ─────────────────────────────────────────────────

export async function createAnnouncementAction(
  input: unknown
): Promise<ActionResult<AnnouncementSelect>> {
  try {
    const user = await requireAuth();
    await requirePermission("announcement:create");
    const payload = await validateSchema(createAnnouncementPayload, input);
    const announcement = await announcementsService.create(user.id, payload);
    return ok(announcement, "Announcement published.");
  } catch (err) {
    return fromError(err);
  }
}

// ─── deleteAnnouncementAction ─────────────────────────────────────────────────

export async function deleteAnnouncementAction(
  input: unknown
): Promise<ActionResult<boolean>> {
  try {
    await requireAuth();
    await requirePermission("announcement:delete");
    const { id } = await validateSchema(uuidParam, input);
    const deleted = await announcementsService.delete(id);
    return ok(deleted, "Announcement removed.");
  } catch (err) {
    return fromError(err);
  }
}
