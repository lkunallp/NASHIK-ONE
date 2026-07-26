import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  pgEnum,
  primaryKey,
  index,
  boolean,
  doublePrecision,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { departments } from "./departments";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const complaintStatusEnum = pgEnum("nashik_complaint_status", [
  "pending",
  "in_progress",
  "resolved",
  "rejected",
  "closed",
]);

export const complaintCategoryEnum = pgEnum("nashik_complaint_category", [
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
]);

export const eventTypeEnum = pgEnum("nashik_complaint_event_type", [
  "STATUS_CHANGE",
  "COMMENT",
  "INTERNAL_NOTE",
  "AI_EVENT",
  "SYSTEM_EVENT",
]);

export const visibilityEnum = pgEnum("nashik_complaint_visibility", [
  "PUBLIC",
  "STAFF",
  "ADMIN",
]);

export const verificationStatusEnum = pgEnum("nashik_verification_status", [
  "pending",
  "verified",
  "failed",
]);

// ─── complaints ───────────────────────────────────────────────────────────────

export const complaints = pgTable("nashik_complaints", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: complaintCategoryEnum("category").notNull(),
  subCategory: text("sub_category"),
  status: complaintStatusEnum("status").notNull().default("pending"),
  ward: text("ward").notNull(),
  address: text("address").notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  imageUrls: text("image_urls").array().default([]),
  submittedById: uuid("submitted_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  assignedToId: uuid("assigned_to_id").references(() => users.id, {
    onDelete: "set null",
  }),
  upvoteCount: integer("upvote_count").notNull().default(0),
  isDraft: boolean("is_draft").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("complaints_status_idx").on(t.status),
  index("complaints_submitted_by_idx").on(t.submittedById),
  index("complaints_category_idx").on(t.category),
]);

// ─── complaint_media ──────────────────────────────────────────────────────────

export const complaintMediaTypeEnum = pgEnum("nashik_complaint_media_type", [
  "image",
  "video",
  "document",
]);

export const complaintMedia = pgTable("nashik_complaint_media", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  type: complaintMediaTypeEnum("type").notNull().default("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── complaint_updates (Unified Event Timeline) ────────────────────────────────

export const complaintUpdates = pgTable("nashik_complaint_updates", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  eventType: eventTypeEnum("event_type").notNull(),
  visibility: visibilityEnum("visibility").notNull().default("PUBLIC"),
  message: text("message").notNull(),
  status: complaintStatusEnum("status"),
  updatedById: uuid("updated_by_id")
    .references(() => users.id, { onDelete: "set null" }), // Nullable for system/AI events
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── complaint_assignments ────────────────────────────────────────────────────

export const complaintAssignments = pgTable("nashik_complaint_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  departmentId: uuid("department_id")
    .references(() => departments.id, { onDelete: "set null" }),
  operatorId: uuid("operator_id")
    .references(() => users.id, { onDelete: "set null" }),
  assignedById: uuid("assigned_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "set null" }),
  assignmentType: text("assignment_type"),
  assignedReason: text("assigned_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── complaint_verifications ──────────────────────────────────────────────────

export const complaintVerifications = pgTable("nashik_complaint_verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  method: text("method").notNull(),
  status: verificationStatusEnum("status").notNull().default("pending"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── complaint_ai_analysis ────────────────────────────────────────────────────

export const complaintAiAnalysis = pgTable("nashik_complaint_ai_analysis", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintId: uuid("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  summary: text("summary"),
  category: text("category"),
  subcategory: text("subcategory"),
  priority: text("priority"),
  severity: text("severity"),
  department: text("department"),
  confidence: doublePrecision("confidence"),
  processingTime: integer("processing_time"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── complaint_upvotes ────────────────────────────────────────────────────────

export const complaintUpvotes = pgTable(
  "nashik_complaint_upvotes",
  {
    complaintId: uuid("complaint_id")
      .notNull()
      .references(() => complaints.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.complaintId, table.userId] })]
);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type ComplaintSelect = typeof complaints.$inferSelect;
export type ComplaintInsert = typeof complaints.$inferInsert;
export type ComplaintMediaSelect = typeof complaintMedia.$inferSelect;
export type ComplaintMediaInsert = typeof complaintMedia.$inferInsert;
export type ComplaintUpdateSelect = typeof complaintUpdates.$inferSelect;
export type ComplaintUpdateInsert = typeof complaintUpdates.$inferInsert;
export type ComplaintAssignmentSelect = typeof complaintAssignments.$inferSelect;
export type ComplaintAssignmentInsert = typeof complaintAssignments.$inferInsert;
export type ComplaintVerificationSelect = typeof complaintVerifications.$inferSelect;
export type ComplaintVerificationInsert = typeof complaintVerifications.$inferInsert;
export type ComplaintAiAnalysisSelect = typeof complaintAiAnalysis.$inferSelect;
export type ComplaintAiAnalysisInsert = typeof complaintAiAnalysis.$inferInsert;
export type ComplaintUpvoteSelect = typeof complaintUpvotes.$inferSelect;
