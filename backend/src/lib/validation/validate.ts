import { z } from "zod";
import { ValidationError } from "@/lib/utils/errors";

// ─── Validate Helper ─────────────────────────────────────────────────────────

/**
 * Parses `input` against `schema`.
 * Returns the typed output on success.
 * Throws `ValidationError` with per-field messages on failure.
 *
 * @example
 * const payload = await validateSchema(createComplaintSchema, formData);
 */
export async function validateSchema<T extends z.ZodTypeAny>(
  schema: T,
  input: unknown
): Promise<z.output<T>> {
  const result = schema.safeParse(input);

  if (!result.success) {
    const fieldErrors = formatZodErrors(result.error);
    const firstMessage =
      Object.values(fieldErrors)[0]?.[0] ?? "Validation failed.";
    throw new ValidationError(firstMessage, fieldErrors);
  }

  return result.data as z.output<T>;
}

// ─── Zod error → field-error map ─────────────────────────────────────────────

function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  const map: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!map[key]) map[key] = [];
    map[key].push(issue.message);
  }

  return map;
}
