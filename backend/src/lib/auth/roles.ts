import "server-only";
import { ForbiddenError } from "@/lib/utils/errors";
import { requireAuth } from "@/lib/auth/session";
import { db } from "@/db/connection";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

// ─── Role Definitions ────────────────────────────────────────────────────────

export type UserRole = "citizen" | "tourist" | "department_operator" | "department_admin" | "super_admin";

/**
 * Ordered role hierarchy: higher index = more permissions.
 * Used by hasPermission() for hierarchical checks.
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  tourist: 0,
  citizen: 1,
  department_operator: 2,
  department_admin: 3,
  super_admin: 4,
};

// ─── Permission Map ──────────────────────────────────────────────────────────

type Permission =
  | "complaint:create"
  | "complaint:read"
  | "complaint:update_own"
  | "complaint:update_any"
  | "complaint:delete_any"
  | "complaint:assign"
  | "announcement:read"
  | "announcement:create"
  | "announcement:delete"
  | "user:read_own"
  | "user:read_any"
  | "user:update_own"
  | "user:update_any"
  | "admin:access";

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  tourist: ["complaint:read", "announcement:read"],
  citizen: [
    "complaint:create",
    "complaint:read",
    "complaint:update_own",
    "announcement:read",
    "user:read_own",
    "user:update_own",
  ],
  department_operator: [
    "complaint:create",
    "complaint:read",
    "complaint:update_own",
    "complaint:update_any",
    "complaint:assign",
    "announcement:read",
    "announcement:create",
    "user:read_own",
    "user:update_own",
  ],
  department_admin: [
    "complaint:create",
    "complaint:read",
    "complaint:update_own",
    "complaint:update_any",
    "complaint:delete_any",
    "complaint:assign",
    "announcement:read",
    "announcement:create",
    "announcement:delete",
    "user:read_own",
    "user:read_any",
    "user:update_own",
    "user:update_any",
    "admin:access",
  ],
  super_admin: [
    "complaint:create",
    "complaint:read",
    "complaint:update_own",
    "complaint:update_any",
    "complaint:delete_any",
    "complaint:assign",
    "announcement:read",
    "announcement:create",
    "announcement:delete",
    "user:read_own",
    "user:read_any",
    "user:update_own",
    "user:update_any",
    "admin:access",
  ],
};

// ─── Role Helpers ────────────────────────────────────────────────────────────

/**
 * Retrieves the role of the currently authenticated user from the database.
 */
export async function getCurrentUserRole(): Promise<UserRole> {
  const authUser = await requireAuth();
  const [profile] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, authUser.id))
    .limit(1);

  return (profile?.role as UserRole) ?? "citizen";
}

/**
 * Returns true if the given role has the specified permission.
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Throws ForbiddenError if the current user lacks the required permission.
 */
export async function requirePermission(permission: Permission): Promise<void> {
  const role = await getCurrentUserRole();
  if (!hasPermission(role, permission)) {
    throw new ForbiddenError(
      `Permission denied: '${permission}' requires role '${Object.keys(
        ROLE_PERMISSIONS
      ).find((r) => ROLE_PERMISSIONS[r as UserRole].includes(permission))}'.`
    );
  }
}

/**
 * Throws ForbiddenError if the current user's role is below the minimum required.
 */
export async function requireRole(minimumRole: UserRole): Promise<void> {
  const role = await getCurrentUserRole();
  if (ROLE_HIERARCHY[role] < ROLE_HIERARCHY[minimumRole]) {
    throw new ForbiddenError(
      `Access denied. Requires role '${minimumRole}' or higher.`
    );
  }
}
