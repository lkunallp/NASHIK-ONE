'use strict';
const { drizzle } = require('drizzle-orm/postgres-js');
const postgres = require('postgres');
const env = require('../config/env');
const schema = require('./schema');

let _db = null;
let _client = null;

/**
 * DatabaseManager
 * Responsible for: connection lifecycle, health checks, and transactions.
 * Import `getDb()` in repositories only — never in services or controllers.
 */
const DatabaseManager = {
  /**
   * Initialises the postgres client and Drizzle ORM instance (singleton).
   * Safe to call multiple times — only creates one connection pool.
   */
  connect() {
    if (_db) return _db;

    let connectionString = env.DATABASE_URL;
    if (!connectionString) {
      const url = env.SUPABASE_URL;
      const key = env.SUPABASE_KEY;

      if (!url) {
        throw new Error(
          'Database Error: DATABASE_URL (or PostgreSQL SUPABASE_URL) must be defined in backend/.env.'
        );
      }
      if (!/^postgres(ql)?:\/\//i.test(url)) {
        throw new Error(
          'Database Error: DATABASE_URL/SUPABASE_URL must be a postgres:// or postgresql:// connection URI.'
        );
      }
      connectionString = key && !url.includes('apikey=') ? `${url}?apikey=${key}` : url;
    }

    _client = postgres(connectionString, {
      max: 10,              // Max connections in pool
      idle_timeout: 30,     // Seconds before idle connection is dropped
      connect_timeout: 10,  // Seconds before connection attempt times out
      prepare: false,       // Required for Supabase transaction pooler (port 6543)
      ssl: { rejectUnauthorized: false },
    });

    _db = drizzle(_client, { schema });

    console.log('✅ Database connection pool initialised.');
    return _db;
  },

  /**
   * Returns the active Drizzle ORM instance.
   * Throws if `connect()` has not been called first.
   */
  getDb() {
    if (!_db) {
      throw new Error(
        'Database Error: Connection not initialised. Call DatabaseManager.connect() first (in server.js).'
      );
    }
    return _db;
  },

  /**
   * Checks liveness of the database by running a lightweight query.
   * Returns an object with `status` and `latencyMs`.
   */
  async healthCheck() {
    const start = Date.now();
    try {
      const db = this.getDb();
      // Run the simplest possible query to verify the connection is live
      await db.execute('SELECT 1');
      return {
        status: 'connected',
        database: 'Supabase PostgreSQL',
        latency: `${Date.now() - start}ms`,
      };
    } catch (err) {
      return {
        status: 'disconnected',
        database: 'Supabase PostgreSQL',
        latency: `${Date.now() - start}ms`,
        error: err.message,
      };
    }
  },

  /**
   * Executes a callback within a database transaction.
   * Rolls back automatically if the callback throws.
   *
   * @param {Function} callback - async (tx) => { ... }
   */
  async transaction(callback) {
    const db = this.getDb();
    return db.transaction(callback);
  },

  /**
   * Gracefully closes the postgres connection pool.
   * Call this during SIGTERM / graceful shutdown in server.js.
   */
  async disconnect() {
    if (_client) {
      await _client.end();
      _db = null;
      _client = null;
      console.log('Database connection pool closed.');
    }
  },
};

module.exports = DatabaseManager;
