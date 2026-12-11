'use strict';

require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { sql } = require('drizzle-orm');
const DatabaseManager = require('./connection');

async function runMigrations() {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('No SQL migration files found.');
    return;
  }

  const db = DatabaseManager.connect();
  try {
    const health = await DatabaseManager.healthCheck();
    if (health.status !== 'connected') {
      throw new Error(`Database health check failed: ${health.error || 'disconnected'}`);
    }
    console.log(`Connected to ${health.database} (${health.latency}).`);

    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `));

    const appliedRows = await db.execute(sql`SELECT filename FROM schema_migrations`);
    const appliedSet = new Set(appliedRows.map((r) => r.filename));

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`Skipping already-applied migration: ${file}`);
        continue;
      }
      const fullPath = path.join(migrationsDir, file);
      const sqlText = fs.readFileSync(fullPath, 'utf8');
      console.log(`Applying migration: ${file}...`);
      await db.execute(sql.raw(sqlText));
      await db.execute(sql`INSERT INTO schema_migrations (filename) VALUES (${file}) ON CONFLICT (filename) DO NOTHING`);
      console.log(`Applied ${file}.`);
    }
  } finally {
    await DatabaseManager.disconnect();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err.cause?.code || '', err.cause?.message || err.message);
  process.exit(1);
});
