import "server-only";
import { createClient } from "@/lib/supabase/server";
import { UnauthorizedError } from "@/lib/utils/errors";
import type { User } from "@supabase/supabase-js";

// ─── Session Helpers ─────────────────────────────────────────────────────────

/**
 * Returns the current Supabase session, or null if not authenticated.
 * Safe to call in Server Components and Server Actions.
 */
export async function getSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}

/**
 * Returns the authenticated Supabase user, or null if not authenticated.
 * Prefer this over getSession() when you only need user identity.
 */
export async function getUser(): Promise<User | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

/**
 * Returns the authenticated user or throws UnauthorizedError.
 * Use at the top of any Server Action or service method that requires auth.
 */
export async function requireAuth(): Promise<User> {
  const user = await getUser();
  if (!user) {
    throw new UnauthorizedError("Authentication required. Please sign in.");
  }
  return user;
}

/**
 * Returns true if there is an active session.
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getSession();
  return session !== null;
}
