import { pgTable, uuid, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";

// ─── Enum ─────────────────────────────────────────────────────────────────────

export const emergencyCategoryEnum = pgEnum("nashik_emergency_category", [
  "police",
  "fire",
  "ambulance",
  "disaster",
  "women",
  "child",
  "utility",
  "local",
]);

// ─── Table ────────────────────────────────────────────────────────────────────

export const emergencyContacts = pgTable("nashik_emergency_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  number: text("number").notNull(),
  category: emergencyCategoryEnum("category").notNull(),
  description: text("description"),
  isNational: boolean("is_national").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  displayOrder: text("display_order").notNull().default("99"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type EmergencyContactSelect = typeof emergencyContacts.$inferSelect;
export type EmergencyContactInsert = typeof emergencyContacts.$inferInsert;
