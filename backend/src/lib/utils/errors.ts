// ─── Application Error Hierarchy ─────────────────────────────────────────────
//
// All custom errors extend AppError, which carries:
//   - statusCode  → maps to HTTP status or action result code
//   - code        → machine-readable error identifier
//   - message     → human-readable description
//
// Usage in Server Actions:
//   catch (err) {
//     if (err instanceof AppError) return fail(err.message, err.code);
//     throw err; // let Next.js error boundary handle unexpected errors
//   }

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode: number, code: string) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    // Restore prototype chain (required when extending Error in TypeScript)
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** 400 — Malformed request or business rule violation */
export class BadRequestError extends AppError {
  constructor(message = "Bad request.") {
    super(message, 400, "BAD_REQUEST");
  }
}

/** 401 — No valid session */
export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

/** 403 — Authenticated but insufficient permissions */
export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, 403, "FORBIDDEN");
  }
}

/** 404 — Resource not found */
export class NotFoundError extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found.`, 404, "NOT_FOUND");
  }
}

/** 409 — Conflict (duplicate resource, optimistic lock failure, etc.) */
export class ConflictError extends AppError {
  constructor(message = "A conflict occurred.") {
    super(message, 409, "CONFLICT");
  }
}

/** 422 — Validation failure with per-field errors */
export class ValidationError extends AppError {
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message = "Validation failed.",
    fieldErrors: Record<string, string[]> = {}
  ) {
    super(message, 422, "VALIDATION_ERROR");
    this.fieldErrors = fieldErrors;
  }
}

/** 500 — Unexpected internal error */
export class InternalError extends AppError {
  constructor(message = "An unexpected error occurred. Please try again.") {
    super(message, 500, "INTERNAL_ERROR");
  }
}

// ─── Type guard ──────────────────────────────────────────────────────────────

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
