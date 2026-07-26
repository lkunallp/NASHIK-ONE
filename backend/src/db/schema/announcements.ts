import { pgTable, uuid, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { users } from "./users";

// ─── Enum ─────────────────────────────────────────────────────────────────────

export const announcementPriorityEnum = pgEnum(
  "nashik_announcement_priority",
  ["low", "medium", "high", "critical"]
);

// ─── Table ────────────────────────────────────────────────────────────────────

export const announcements = pgTable("nashik_announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  department: text("department").notNull(),
  priority: announcementPriorityEnum("priority").notNull().default("medium"),
  tags: text("tags").array().notNull().default([]),
  viewCount: integer("view_count").notNull().default(0),
  publishedById: uuid("published_by_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  publishedAt: timestamp("published_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type AnnouncementSelect = typeof announcements.$inferSelect;
export type AnnouncementInsert = typeof announcements.$inferInsert;
