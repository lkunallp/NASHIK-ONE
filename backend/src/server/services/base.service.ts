import "server-only";
import type { IBaseRepository, PaginationOptions, PaginatedResult } from "@/server/repositories/base.repository";
import type { Logger } from "@/lib/utils/logger";
import { createLogger } from "@/lib/utils/logger";

/**
 * BaseService<TSelect, TInsert>
 *
 * Abstract base for all domain services.
 * Services hold a typed repository reference and a scoped logger.
 * They never import Drizzle or Supabase directly — only repositories.
 *
 * Responsibilities:
 *  - Orchestrate repository calls
 *  - Apply business rules (Sprint 3)
 *  - Log operations
 *
 * NOT responsible for:
 *  - HTTP concerns
 *  - Validation (done at action boundary)
 *  - Auth session (injected by actions)
 */
export abstract class BaseService<TSelect, TInsert> {
  protected readonly repo: IBaseRepository<TSelect, TInsert>;
  protected readonly log: Logger;

  constructor(
    repo: IBaseRepository<TSelect, TInsert>,
    logContext: string
  ) {
    this.repo = repo;
    this.log = createLogger(logContext);
  }

  async findById(id: string): Promise<TSelect | null> {
    this.log.debug("findById", { id });
    return this.repo.findById(id);
  }

  async findAll(
    options?: PaginationOptions
  ): Promise<PaginatedResult<TSelect>> {
    this.log.debug("findAll", options);
    return this.repo.findAll(options);
  }
}
