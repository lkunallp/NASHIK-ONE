'use strict';

/**
 * Logger Utility
 *
 * A lightweight, structured logger for the Nashik One backend.
 *
 * Design goals:
 *  - Zero external dependencies (uses console under the hood).
 *  - Colour-coded output in development for fast visual scanning.
 *  - Structured plain text in production (easy to forward to log aggregators).
 *  - Interface mirrors Winston/Pino — replace internals later without
 *    touching a single line of application code.
 *
 * Usage:
 *   const { createLogger } = require('../utils/logger');
 *   const log = createLogger('AuthController');
 *   log.info('User logged in', { userId });
 *   log.error('DB query failed', error);
 */

const IS_DEV = (process.env.NODE_ENV || 'development') === 'development';

// ANSI colour codes (only applied in dev)
const COLOURS = {
  reset:  '\x1b[0m',
  grey:   '\x1b[90m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  blue:   '\x1b[36m',
  bold:   '\x1b[1m',
};

const LEVEL_CONFIG = {
  debug: { label: 'DEBUG', colour: COLOURS.grey,   fn: 'log'   },
  info:  { label: 'INFO ', colour: COLOURS.green,  fn: 'log'   },
  warn:  { label: 'WARN ', colour: COLOURS.yellow, fn: 'warn'  },
  error: { label: 'ERROR', colour: COLOURS.red,    fn: 'error' },
};

/**
 * Formats a log entry string.
 * @param {string} level   - Log level key
 * @param {string} context - Context label (module name)
 * @param {string} message - Message to log
 * @returns {string}
 */
function formatEntry(level, context, message) {
  const { label, colour } = LEVEL_CONFIG[level];
  const timestamp = new Date().toISOString();

  if (IS_DEV) {
    return (
      `${COLOURS.grey}${timestamp}${COLOURS.reset} ` +
      `${colour}${COLOURS.bold}[${label}]${COLOURS.reset} ` +
      `${COLOURS.blue}[${context}]${COLOURS.reset} ` +
      `${message}`
    );
  }

  // Production: plain structured text — forward to external aggregators
  return `${timestamp} [${label}] [${context}] ${message}`;
}

/**
 * Serialises optional metadata / error objects attached to a log call.
 * @param {*} [meta]
 * @returns {string}
 */
function serialiseMeta(meta) {
  if (!meta) return '';
  if (meta instanceof Error) {
    return ` | ${meta.message}` + (IS_DEV && meta.stack ? `\n${meta.stack}` : '');
  }
  try {
    return ' | ' + JSON.stringify(meta);
  } catch {
    return ' | [non-serialisable metadata]';
  }
}

/**
 * Creates a named logger instance bound to a context label.
 *
 * @param {string} context - Module/component name (e.g. 'AuthService')
 * @returns {{ debug, info, warn, error }}
 */
function createLogger(context = 'App') {
  const log = (level, message, meta) => {
    const { fn } = LEVEL_CONFIG[level];
    const entry = formatEntry(level, context, message) + serialiseMeta(meta);
    // eslint-disable-next-line no-console
    console[fn](entry);
  };

  return {
    /** @param {string} message @param {*} [meta] */
    debug: (message, meta) => log('debug', message, meta),
    /** @param {string} message @param {*} [meta] */
    info:  (message, meta) => log('info',  message, meta),
    /** @param {string} message @param {*} [meta] */
    warn:  (message, meta) => log('warn',  message, meta),
    /** @param {string} message @param {*} [meta] */
    error: (message, meta) => log('error', message, meta),
  };
}

// Root application logger — use for app-level events (startup, shutdown)
const rootLogger = createLogger('Nashik-One');

module.exports = { createLogger, logger: rootLogger };
