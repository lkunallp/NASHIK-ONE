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

export const feedback = pgTable(
  "nashik_feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("feedback_user_id_idx").on(t.userId)]
);

// ─── Inferred types ───────────────────────────────────────────────────────────

export type FeedbackSelect = typeof feedback.$inferSelect;
export type FeedbackInsert = typeof feedback.$inferInsert;
