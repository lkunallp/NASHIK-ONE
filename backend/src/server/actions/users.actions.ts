"use server";

import { usersService } from "@/server/services/users.service";
import { requireAuth } from "@/lib/auth/session";
import { validateSchema } from "@/lib/validation/validate";
import { updateProfilePayload } from "@/lib/validation/schemas";
import { ok, fromError, type ActionResult } from "@/lib/utils/response";
import type { UserSelect } from "@/db/schema";

// ─── getProfileAction ─────────────────────────────────────────────────────────

/**
 * Returns the authenticated user's profile.
 */
export async function getProfileAction(): Promise<ActionResult<UserSelect>> {
  try {
    const user = await requireAuth();
    const profile = await usersService.getProfile(user.id);
    if (!profile) return fromError(new Error("User profile not found."));
    return ok(profile);
  } catch (err) {
    return fromError(err);
  }
}

// ─── updateProfileAction ──────────────────────────────────────────────────────

/**
 * Updates the authenticated user's own profile.
 */
export async function updateProfileAction(
  input: unknown
): Promise<ActionResult<UserSelect>> {
  try {
    const user = await requireAuth();
    const payload = await validateSchema(updateProfilePayload, input);
    const updated = await usersService.updateProfile(user.id, payload);
    if (!updated) return fromError(new Error("Profile update failed."));
    return ok(updated, "Profile updated successfully.");
  } catch (err) {
    return fromError(err);
  }
}
