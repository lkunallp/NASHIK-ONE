'use strict';

require('dotenv').config();

const app             = require('./app');
const env             = require('./config/env');
const DatabaseManager = require('./database/connection');
const { logger }      = require('./utils/logger');

const PORT = env.PORT || 5001;

// ─── Database Initialisation ──────────────────────────────────────────────────
// Attempt to connect before binding the HTTP server.
// The server still starts if credentials are missing — /api/v1/health/database
// will report "disconnected" until real credentials are provided.
try {
  if (env.DATABASE_URL || (env.SUPABASE_URL && env.SUPABASE_KEY)) {
    DatabaseManager.connect();
    logger.info('Database connection pool ready.');
  } else {
    logger.warn('Skipping DB connection — DATABASE_URL or SUPABASE_URL/SUPABASE_KEY not set.');
  }
} catch (err) {
  logger.error('Database connection failed at startup.', err);
}

// ─── HTTP Server ─────────────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
  logger.info(`API Base:   http://localhost:${PORT}/api/v1`);
  logger.info(`Health:     http://localhost:${PORT}/api/v1/health`);
  logger.info(`DB Health:  http://localhost:${PORT}/api/v1/health/database`);
});

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
const shutdown = async (signal) => {
  logger.warn(`${signal} received — shutting down gracefully...`);
  server.close(async () => {
    await DatabaseManager.disconnect();
    logger.info('HTTP server and database pool closed. Goodbye.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION — initiating shutdown.', err);
  shutdown('unhandledRejection');
});
