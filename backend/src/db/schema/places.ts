import {
  pgTable,
  uuid,
  text,
  timestamp,
  real,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";

// ─── Enum ─────────────────────────────────────────────────────────────────────

export const placeCategoryEnum = pgEnum("nashik_place_category", [
  "temple",
  "winery",
  "park",
  "museum",
  "market",
  "waterfall",
  "dam",
  "restaurant",
  "hospital",
  "school",
  "bank",
  "atm",
  "government",
  "entertainment",
]);

// ─── Table ────────────────────────────────────────────────────────────────────

export const places = pgTable("nashik_places", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: placeCategoryEnum("category").notNull(),
  address: text("address").notNull(),
  lat: real("lat"),
  lng: real("lng"),
  phone: text("phone"),
  openHours: text("open_hours"),
  rating: real("rating"),
  imageUrls: text("image_urls").array().default([]),
  tags: text("tags").array().default([]),
  isFeatured: boolean("is_featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ─── Inferred types ───────────────────────────────────────────────────────────

export type PlaceSelect = typeof places.$inferSelect;
export type PlaceInsert = typeof places.$inferInsert;
