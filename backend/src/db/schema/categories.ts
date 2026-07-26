import { pgTable, text, timestamp, pgEnum } from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const categoryTypeEnum = pgEnum("nashik_category_type", ["complaint", "place"]);

// ─── Table ────────────────────────────────────────────────────────────────────

export const categories = pgTable("nashik_categories", {
  // Using a slug as the primary key so that existing frontend 
  // hardcoded enums (like "roads", "water") map directly.
  slug: text("slug").primaryKey(), 
  name: text("name").notNull(),
  type: categoryTypeEnum("type").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type CategorySelect = typeof categories.$inferSelect;
export type CategoryInsert = typeof categories.$inferInsert;
