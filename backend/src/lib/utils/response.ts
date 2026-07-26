import { ValidationError, isAppError } from "@/lib/utils/errors";

// ─── Response Types ───────────────────────────────────────────────────────────
//
// All Server Actions return one of these two shapes so the client
// can type-narrow without try/catch.

export type ActionSuccess<T> = {
  success: true;
  data: T;
  message?: string;
  pagination?: Pagination;
};

export type ActionError = {
  success: false;
  message: string;
  code: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T> = ActionSuccess<T> | ActionError;

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

// ─── Builders ────────────────────────────────────────────────────────────────

/**
 * Wrap a successful result.
 */
export function ok<T>(
  data: T,
  message?: string,
  pagination?: Pagination
): ActionSuccess<T> {
  return { success: true, data, message, pagination };
}

/**
 * Wrap an error result.
 * Accepts either a raw message+code pair or an AppError instance.
 */
export function fail(
  message: string,
  code = "UNKNOWN_ERROR",
  fieldErrors?: Record<string, string[]>
): ActionError {
  return { success: false, message, code, fieldErrors };
}

/**
 * Wrap a paginated result.
 */
export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): ActionSuccess<T[]> {
  return ok(data, undefined, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
}

// ─── Error → ActionError converter ───────────────────────────────────────────

/**
 * Converts any thrown value into a typed ActionError.
 * Use inside Server Actions to avoid leaking stack traces.
 *
 * @example
 * try { ... } catch (err) { return fromError(err); }
 */
export function fromError(err: unknown): ActionError {
  if (isAppError(err)) {
    const fieldErrors =
      err instanceof ValidationError ? err.fieldErrors : undefined;
    return fail(err.message, err.code, fieldErrors);
  }
  // Unexpected errors — do not expose internals
  console.error("[fromError] Unhandled error:", err);
  return fail("An unexpected error occurred. Please try again.", "INTERNAL_ERROR");
}
