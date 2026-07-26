import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set.");
}

/**
 * Shared postgres connection pool for Drizzle.
 * `max: 1` is recommended for serverless environments (e.g. Vercel Edge/Lambda)
 * to avoid exhausting the connection pool.
 */
const client = postgres(connectionString, { max: 1 });

/**
 * Drizzle ORM instance — the single DB accessor for all repositories.
 * Import this in repositories only; never in services or actions.
 */
export const db = drizzle(client, { schema });
