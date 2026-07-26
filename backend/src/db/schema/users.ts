import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("nashik_user_role", [
  "citizen",
  "tourist",
  "department_operator",
  "department_admin",
  "super_admin",
]);

// ─── Table ────────────────────────────────────────────────────────────────────

/**
 * `nashik_users` — mirrors the auth.users table from Supabase Auth.
 * The `id` column is a foreign key referencing `auth.users(id)`.
 * Created via database trigger on user sign-up.
 */
export const users = pgTable("nashik_users", {
  id: uuid("id").primaryKey(), // FK → auth.users(id)
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  ward: text("ward"),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  role: userRoleEnum("role").notNull().default("citizen"),
  language: text("language").notNull().default("en"),
  isVerified: boolean("is_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  index("users_role_idx").on(t.role),
  index("users_ward_idx").on(t.ward),
]);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type UserSelect = typeof users.$inferSelect;
export type UserInsert = typeof users.$inferInsert;
