import { z } from "zod";

// ─── Shared Primitives ────────────────────────────────────────────────────────
// These compose into feature-level schemas without duplication.

export const indianPhone = z
  .string()
  .regex(/^[6-9]\d{9}$/, "Must be a valid 10-digit Indian mobile number");

export const uuidParam = z.object({
  id: z.string().uuid("Invalid ID format"),
});

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Complaint API Schemas ────────────────────────────────────────────────────

export const createComplaintPayload = z.object({
  title: z.string().min(10).max(100),
  description: z.string().min(30).max(1000),
  category: z.enum([
    "roads",
    "water",
    "electricity",
    "sanitation",
    "parks",
    "drainage",
    "streetlights",
    "encroachment",
    "noise",
    "other",
  ] as const),
  ward: z.string().min(1),
  address: z.string().min(10).max(200),
  phone: indianPhone.optional(),
});

export const updateComplaintStatusPayload = z.object({
  status: z.enum(["pending", "in_progress", "resolved", "rejected"] as const),
  note: z.string().max(500).optional(),
});

export const listComplaintsQuery = paginationQuery.extend({
  status: z
    .enum(["pending", "in_progress", "resolved", "rejected"] as const)
    .optional(),
  category: z.string().optional(),
  ward: z.string().optional(),
  userId: z.string().uuid().optional(),
});

// ─── Auth API Schemas ─────────────────────────────────────────────────────────

export const loginPayload = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const registerPayload = z.object({
  name: z.string().min(2).max(60),
  email: z.string().email(),
  phone: indianPhone,
  ward: z.string().min(1),
  password: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Needs upper, lower & digit"),
});

// ─── User API Schemas ─────────────────────────────────────────────────────────

export const updateProfilePayload = z.object({
  name: z.string().min(2).max(60).optional(),
  phone: indianPhone.optional(),
  bio: z.string().max(200).optional(),
  ward: z.string().optional(),
  language: z.enum(["en", "mr", "hi"]).optional(),
});

// ─── Announcement API Schemas ─────────────────────────────────────────────────

export const createAnnouncementPayload = z.object({
  title: z.string().min(5).max(200),
  body: z.string().min(20).max(5000),
  department: z.string().min(2).max(100),
  priority: z.enum(["low", "medium", "high", "critical"] as const),
  tags: z.array(z.string()).max(10).default([]),
  expiresAt: z.string().datetime().optional(),
});

export const listAnnouncementsQuery = paginationQuery.extend({
  priority: z
    .enum(["low", "medium", "high", "critical"] as const)
    .optional(),
  department: z.string().optional(),
});

// ─── Exported type aliases ────────────────────────────────────────────────────

export type CreateComplaintPayload = z.infer<typeof createComplaintPayload>;
export type UpdateComplaintStatusPayload = z.infer<
  typeof updateComplaintStatusPayload
>;
export type ListComplaintsQuery = z.infer<typeof listComplaintsQuery>;
export type LoginPayload = z.infer<typeof loginPayload>;
export type RegisterPayload = z.infer<typeof registerPayload>;
export type UpdateProfilePayload = z.infer<typeof updateProfilePayload>;
export type CreateAnnouncementPayload = z.infer<
  typeof createAnnouncementPayload
>;
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuery>;
export type PaginationQuery = z.infer<typeof paginationQuery>;
export type UuidParam = z.infer<typeof uuidParam>;
