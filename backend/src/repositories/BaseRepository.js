'use strict';
const { eq, and, desc, asc, count, sql } = require('drizzle-orm');
const DatabaseManager = require('../database/connection');

/**
 * BaseRepository
 *
 * A generic data-access layer that all domain repositories will extend.
 * Responsibilities:
 *  - Wraps Drizzle ORM CRUD operations with consistent error handling.
 *  - Provides standard `findById`, `findAll`, `create`, `update`, `delete`, `exists`, `paginate`.
 *  - Never contains business logic — only query building and data mapping.
 *
 * Usage:
 *   class UsersRepository extends BaseRepository {
 *     constructor() { super(schema.users); }
 *   }
 */
class BaseRepository {
  /**
   * @param {object} table - A Drizzle table object from `database/schema/index.js`
   */
  constructor(table) {
    if (!table) {
      throw new Error('BaseRepository requires a Drizzle table object.');
    }
    this.table = table;
  }

  /**
   * Returns the active Drizzle ORM instance.
   * @returns {import('drizzle-orm/postgres-js').PostgresJsDatabase}
   */
  get db() {
    return DatabaseManager.getDb();
  }

  // ─── Core CRUD Methods ────────────────────────────────────────────────────────

  /**
   * Find a single record by its primary key `id` (UUID).
   * Returns `null` if not found.
   * @param {string} id
   */
  async findById(id) {
    const results = await this.db
      .select()
      .from(this.table)
      .where(eq(this.table.id, id))
      .limit(1);
    return results[0] ?? null;
  }

  /**
   * Find all records in the table.
   * @param {object} [options]
   * @param {object} [options.orderBy]         - Drizzle column to sort by
   * @param {'asc'|'desc'} [options.direction] - Sort direction (default: 'desc')
   */
  async findAll({ orderBy, direction = 'desc' } = {}) {
    const query = this.db.select().from(this.table);
    if (orderBy) {
      query.orderBy(direction === 'asc' ? asc(orderBy) : desc(orderBy));
    }
    return query;
  }

  /**
   * Insert a new record.
   * @param {object} data - Column values to insert
   * @returns {object} The newly created record
   */
  async create(data) {
    const results = await this.db
      .insert(this.table)
      .values(data)
      .returning();
    return results[0];
  }

  /**
   * Update a record by `id`.
   * @param {string} id
   * @param {object} data - Partial column values to update
   * @returns {object|null} The updated record, or null if not found
   */
  async update(id, data) {
    const results = await this.db
      .update(this.table)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(this.table.id, id))
      .returning();
    return results[0] ?? null;
  }

  /**
   * Delete a record by `id`.
   * @param {string} id
   * @returns {object|null} The deleted record, or null if not found
   */
  async delete(id) {
    const results = await this.db
      .delete(this.table)
      .where(eq(this.table.id, id))
      .returning();
    return results[0] ?? null;
  }

  /**
   * Check whether a record exists by `id`.
   * @param {string} id
   * @returns {boolean}
   */
  async exists(id) {
    const results = await this.db
      .select({ id: this.table.id })
      .from(this.table)
      .where(eq(this.table.id, id))
      .limit(1);
    return results.length > 0;
  }

  // ─── Pagination ───────────────────────────────────────────────────────────────

  /**
   * Fetches a paginated subset of records, along with total count metadata.
   *
   * @param {object} [options]
   * @param {number} [options.page=1]      - Page number (1-indexed)
   * @param {number} [options.limit=10]    - Records per page
   * @param {object} [options.where]       - Drizzle where clause
   * @param {object} [options.orderBy]     - Drizzle column to sort by
   * @param {'asc'|'desc'} [options.direction='desc'] - Sort direction
   *
   * @returns {{ data: object[], meta: { total: number, page: number, limit: number, totalPages: number } }}
   */
  async paginate({ page = 1, limit = 10, where, orderBy, direction = 'desc' } = {}) {
    const offset = (page - 1) * limit;

    // Build queries with optional where clause
    let dataQuery = this.db.select().from(this.table);
    let countQuery = this.db.select({ total: count() }).from(this.table);

    if (where) {
      dataQuery = dataQuery.where(where);
      countQuery = countQuery.where(where);
    }

    if (orderBy) {
      dataQuery = dataQuery.orderBy(direction === 'asc' ? asc(orderBy) : desc(orderBy));
    }

    dataQuery = dataQuery.limit(limit).offset(offset);

    const [data, [{ total }]] = await Promise.all([dataQuery, countQuery]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = BaseRepository;
