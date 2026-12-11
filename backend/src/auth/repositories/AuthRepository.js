'use strict';

const { eq } = require('drizzle-orm');
const BaseRepository = require('../../repositories/BaseRepository');
const schema = require('../../database/schema');

/**
 * AuthRepository
 *
 * Data access layer for authentication operations.
 * Extends BaseRepository for the `nashik_users` table.
 * Credentials (password hashes, refresh tokens) are managed via a JOIN on
 * `nashik_user_credentials`.
 *
 * Never contains business logic — only query operations.
 */
class AuthRepository extends BaseRepository {
  constructor() {
    super(schema.users);
    this.credentials = schema.userCredentials;
  }

  // ─── User Lookups ─────────────────────────────────────────────────────────────

  /**
   * Find a user by email address.
   * Returns null if not found — never throws on missing user.
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  async findByEmail(email) {
    const results = await this.db
      .select()
      .from(this.table)
      .where(eq(this.table.email, email.toLowerCase().trim()))
      .limit(1);
    return results[0] ?? null;
  }

  /**
   * Find user profile + credentials in a single query using a join.
   * Used by login flow to get both profile and passwordHash at once.
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  async findByEmailWithCredentials(email) {
    const results = await this.db
      .select({
        // User profile fields
        id:          this.table.id,
        name:        this.table.name,
        email:       this.table.email,
        role:        this.table.role,
        isVerified:  this.table.isVerified,
        createdAt:   this.table.createdAt,
        // Credential fields
        passwordHash:          this.credentials.passwordHash,
        refreshTokenHash:      this.credentials.refreshTokenHash,
        refreshTokenExpiresAt: this.credentials.refreshTokenExpiresAt,
      })
      .from(this.table)
      .innerJoin(
        this.credentials,
        eq(this.table.id, this.credentials.userId)
      )
      .where(eq(this.table.email, email.toLowerCase().trim()))
      .limit(1);
    return results[0] ?? null;
  }

  // ─── User Creation ────────────────────────────────────────────────────────────

  /**
   * Creates a user profile row and a credentials row atomically in a transaction.
   * @param {object} userData       - Fields for nashik_users
   * @param {string} passwordHash   - bcrypt hash for nashik_user_credentials
   * @returns {Promise<object>} The newly created user profile (without credentials)
   */
  async createWithCredentials(userData, passwordHash) {
    const db = this.db;
    return db.transaction(async (tx) => {
      const [user] = await tx
        .insert(this.table)
        .values(userData)
        .returning();

      await tx
        .insert(this.credentials)
        .values({ userId: user.id, passwordHash });

      return user;
    });
  }

  // ─── Credentials Management ───────────────────────────────────────────────────

  /**
   * Fetches the credentials row for a given userId.
   * @param {string} userId
   * @returns {Promise<object|null>}
   */
  async getCredentials(userId) {
    const results = await this.db
      .select()
      .from(this.credentials)
      .where(eq(this.credentials.userId, userId))
      .limit(1);
    return results[0] ?? null;
  }

  /**
   * Stores a bcrypt hash of the new refresh token and its expiry.
   * Overwrites any previous refresh token (single active session per user).
   * @param {string} userId
   * @param {string|null} refreshTokenHash - Pass null to invalidate (logout)
   * @param {Date|null}   expiresAt
   * @returns {Promise<void>}
   */
  async updateRefreshToken(userId, refreshTokenHash, expiresAt) {
    await this.db
      .update(this.credentials)
      .set({
        refreshTokenHash,
        refreshTokenExpiresAt: expiresAt,
        lastLoginAt: refreshTokenHash ? new Date() : undefined,
        updatedAt:   new Date(),
      })
      .where(eq(this.credentials.userId, userId));
  }
}

module.exports = AuthRepository;
