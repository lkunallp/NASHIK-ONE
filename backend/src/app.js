'use strict';

const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const compression  = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit    = require('express-rate-limit');

// Note: express-mongo-sanitize → omitted, using PostgreSQL (immune to NoSQL injection).
// xss-clean + hpp → omitted, incompatible with Express 5 read-only req.query.
// SQL injection prevention handled by Drizzle ORM parameterised queries.

const v1Router     = require('./routes/v1');
const notFound     = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const { logger }   = require('./utils/logger');

const app = express();

// ─── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || (process.env.NODE_ENV === 'production' ? false : true),
  credentials: true,
}));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs:        15 * 60 * 1000, // 15 min window
  max:             100,             // 100 req per IP per window
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again in 15 minutes.',
    code:    'TOO_MANY_REQUESTS',
    errors:  [],
  },
});
app.use('/api', apiLimiter);

// ─── Logging ──────────────────────────────────────────────────────────────────
// Morgan dev format in dev; combined (Apache-style) in production
const morganFormat = (process.env.NODE_ENV || 'development') === 'development'
  ? 'dev'
  : 'combined';
app.use(morgan(morganFormat, {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

// ─── Parsers ──────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(compression());

// ─── Versioned API Routes ─────────────────────────────────────────────────────
// All API routes live under /api/v1/
// Future versions: mount /api/v2/ here without removing v1
app.use('/api/v1', v1Router);

// ─── 404 Handler ──────────────────────────────────────────────────────────────
// Must be registered after all valid routes
app.use(notFound);

// ─── Global Error Handler ─────────────────────────────────────────────────────
// Must be the LAST middleware — 4-argument signature is required by Express
app.use(errorHandler);

module.exports = app;
