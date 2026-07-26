// ─── Structured Logger ────────────────────────────────────────────────────────
//
// Thin wrapper over console that:
//  - Prefixes every line with level + timestamp in development
//  - Suppresses debug/info in production
//  - Carries a context label (e.g. "AuthService", "ComplaintsRepository")
//
// Usage:
//   const log = createLogger("AuthService");
//   log.info("User signed in", { userId });
//   log.error("Failed to create complaint", err);

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const MIN_LEVEL: LogLevel =
  process.env.NODE_ENV === "production" ? "warn" : "debug";

function shouldLog(level: LogLevel): boolean {
  return LEVELS[level] >= LEVELS[MIN_LEVEL];
}

function format(level: LogLevel, context: string, message: string): string {
  const ts = new Date().toISOString();
  return `[${ts}] [${level.toUpperCase()}] [${context}] ${message}`;
}

export interface Logger {
  debug(message: string, meta?: unknown): void;
  info(message: string, meta?: unknown): void;
  warn(message: string, meta?: unknown): void;
  error(message: string, meta?: unknown): void;
}

/**
 * Creates a scoped logger for a given context (class or module name).
 */
export function createLogger(context: string): Logger {
  const log = (level: LogLevel, message: string, meta?: unknown) => {
    if (!shouldLog(level)) return;
    const line = format(level, context, message);
    if (meta !== undefined) {
      // eslint-disable-next-line no-console
      console[level](line, meta);
    } else {
      // eslint-disable-next-line no-console
      console[level](line);
    }
  };

  return {
    debug: (msg, meta?) => log("debug", msg, meta),
    info: (msg, meta?) => log("info", msg, meta),
    warn: (msg, meta?) => log("warn", msg, meta),
    error: (msg, meta?) => log("error", msg, meta),
  };
}
