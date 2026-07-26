import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

// ─── Table ────────────────────────────────────────────────────────────────────

export const aiLogs = pgTable(
  "nashik_ai_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    prompt: text("prompt").notNull(),
    response: text("response"),
    tokens: integer("tokens"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("ai_logs_user_id_idx").on(t.userId)]
);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type AiLogSelect = typeof aiLogs.$inferSelect;
export type AiLogInsert = typeof aiLogs.$inferInsert;
