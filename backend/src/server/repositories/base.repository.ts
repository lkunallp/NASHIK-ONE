import "server-only";
import type { PgDatabase } from "drizzle-orm/pg-core";

// ─── Pagination Input ─────────────────────────────────────────────────────────

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

// ─── Base Repository Interface ────────────────────────────────────────────────
//
// Defines the standard CRUD contract.
// Each concrete repository implements this for its own TSelect / TInsert pair.
//
// SOLID:
//  - Single Responsibility: only DB access, no business logic
//  - Open/Closed: extend via subclassing, not modification
//  - Liskov: concrete repos are substitutable for the interface
//  - Interface Segregation: each repo may add domain-specific query methods
//  - Dependency Inversion: services depend on this interface, not concrete classes

export interface IBaseRepository<TSelect, TInsert> {
  findById(id: string): Promise<TSelect | null>;
  findAll(options?: PaginationOptions): Promise<PaginatedResult<TSelect>>;
  create(data: TInsert): Promise<TSelect>;
  update(id: string, data: Partial<TInsert>): Promise<TSelect | null>;
  delete(id: string): Promise<boolean>;
}

// ─── Abstract Base ────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export abstract class BaseRepository<TSelect, TInsert>
  implements IBaseRepository<TSelect, TInsert>
{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  protected readonly db: PgDatabase<any, any, any>;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(db: PgDatabase<any, any, any>) {
    this.db = db;
  }

  abstract findById(id: string): Promise<TSelect | null>;
  abstract findAll(
    options?: PaginationOptions
  ): Promise<PaginatedResult<TSelect>>;
  abstract create(data: TInsert): Promise<TSelect>;
  abstract update(id: string, data: Partial<TInsert>): Promise<TSelect | null>;
  abstract delete(id: string): Promise<boolean>;

  /** Compute offset from page + limit */
  protected offset(page = 1, limit = 20): number {
    return (page - 1) * limit;
  }
}
