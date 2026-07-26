import {
  pgTable,
  uuid,
  text,
  timestamp,
  pgEnum,
  primaryKey,
} from "drizzle-orm/pg-core";
import { users } from "./users";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const departmentMemberRoleEnum = pgEnum("nashik_dept_member_role", [
  "head",
  "staff",
]);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const departments = pgTable("nashik_departments", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  headId: uuid("head_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const departmentMembers = pgTable(
  "nashik_department_members",
  {
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: departmentMemberRoleEnum("role").notNull().default("staff"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.departmentId, table.userId] })]
);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type DepartmentSelect = typeof departments.$inferSelect;
export type DepartmentInsert = typeof departments.$inferInsert;
export type DepartmentMemberSelect = typeof departmentMembers.$inferSelect;
export type DepartmentMemberInsert = typeof departmentMembers.$inferInsert;
