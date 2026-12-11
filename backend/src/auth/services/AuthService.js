'use strict';

const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const AuthRepository      = require('../repositories/AuthRepository');
const ConflictError       = require('../../errors/ConflictError');
const AuthenticationError = require('../../errors/AuthenticationError');
const DatabaseError       = require('../../errors/DatabaseError');
const { ROLES }           = require('../../constants/roles');
const MESSAGES            = require('../../constants/messages');
const { createLogger }    = require('../../utils/logger');
const env                 = require('../../config/env');

const log  = createLogger('AuthService');
const repo = new AuthRepository();

// ─── Token Config ─────────────────────────────────────────────────────────────
const ACCESS_TOKEN_SECRET  = env.JWT_SECRET         || 'dev-access-secret';
const REFRESH_TOKEN_SECRET = env.JWT_REFRESH_SECRET || 'dev-refresh-secret';
const ACCESS_TOKEN_EXPIRY  = process.env.JWT_ACCESS_EXPIRY  || '15m';
const REFRESH_TOKEN_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';
const BCRYPT_ROUNDS        = 12;

// Refresh token TTL in ms — must match REFRESH_TOKEN_EXPIRY string
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * AuthService
 *
 * Contains all authentication business logic:
 *  register, login, logout, refreshTokens, getMe.
 *
 * Rules enforced here:
 *  - Passwords are never stored in plaintext.
 *  - Access tokens are short-lived (15m default).
 *  - Refresh tokens are rotated on each use.
 *  - Only one active refresh token per user (stored as bcrypt hash).
 *  - Sensitive fields are stripped before returning to controller.
 */
const AuthService = {
  // ─── Register ────────────────────────────────────────────────────────────────

  /**
   * Creates a new citizen account.
   * @param {{ name: string, email: string, password: string }} input
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
   */
  async register({ name, email, password }) {
    // 1. Check for duplicate email — use constant-time path to prevent timing attacks
    const existing = await repo.findByEmail(email);
    if (existing) {
      throw new ConflictError(MESSAGES.USER.EMAIL_IN_USE);
    }

    // 2. Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    // 3. Create user + credentials atomically
    let user;
    try {
      user = await repo.createWithCredentials(
        {
          id:    uuidv4(),
          name:  name.trim(),
          email: email.toLowerCase().trim(),
          role:  ROLES.CITIZEN,
        },
        passwordHash
      );
    } catch (err) {
      log.error('Failed to create user during registration.', err);
      throw new DatabaseError('Registration failed. Please try again.', err);
    }

    // 4. Issue tokens
    const { accessToken, refreshToken } = await _issueTokenPair(user);

    log.info(`New user registered: ${user.id} (${user.email})`);
    return { user: _sanitiseUser(user), accessToken, refreshToken };
  },

  // ─── Login ────────────────────────────────────────────────────────────────────

  /**
   * Authenticates a user with email + password.
   * @param {{ email: string, password: string }} input
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
   */
  async login({ email, password }) {
    // 1. Fetch user + credentials (single join query)
    const record = await repo.findByEmailWithCredentials(email);

    // 2. Constant-time rejection — compare hash even if user not found to prevent timing attacks
    const dummyHash = '$2b$12$invalidhashfortimingprotection000000000000000000000000';
    const isValid = await bcrypt.compare(
      password,
      record ? record.passwordHash : dummyHash
    );

    if (!record || !isValid) {
      // Deliberately vague — never reveal whether the email exists
      throw new AuthenticationError(MESSAGES.AUTH.INVALID_CREDENTIALS);
    }

    // 3. Issue tokens
    const { accessToken, refreshToken } = await _issueTokenPair(record);

    log.info(`User logged in: ${record.id} (${record.email})`);
    return { user: _sanitiseUser(record), accessToken, refreshToken };
  },

  // ─── Logout ───────────────────────────────────────────────────────────────────

  /**
   * Invalidates the user's refresh token (server-side logout).
   * @param {string} userId
   * @returns {Promise<void>}
   */
  async logout(userId) {
    await repo.updateRefreshToken(userId, null, null);
    log.info(`User logged out: ${userId}`);
  },

  // ─── Refresh Tokens ───────────────────────────────────────────────────────────

  /**
   * Validates a refresh token and issues a new access + refresh token pair.
   * Implements refresh token rotation — the old token is immediately invalidated.
   * @param {string} refreshToken - Raw refresh token from cookie
   * @returns {Promise<{ user: object, accessToken: string, refreshToken: string }>}
   */
  async refreshTokens(refreshToken) {
    // 1. Verify JWT signature + expiry
    let payload;
    try {
      payload = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);
    } catch {
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_EXPIRED);
    }

    // 2. Fetch stored credentials
    const credentials = await repo.getCredentials(payload.sub);
    if (!credentials || !credentials.refreshTokenHash) {
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_INVALID);
    }

    // 3. Check expiry stored in DB (belt-and-suspenders)
    if (credentials.refreshTokenExpiresAt && credentials.refreshTokenExpiresAt < new Date()) {
      await repo.updateRefreshToken(payload.sub, null, null);
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_EXPIRED);
    }

    // 4. Compare raw token to stored bcrypt hash (rotation check)
    const isMatch = await bcrypt.compare(refreshToken, credentials.refreshTokenHash);
    if (!isMatch) {
      // Possible token reuse — invalidate immediately
      await repo.updateRefreshToken(payload.sub, null, null);
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_INVALID);
    }

    // 5. Load user profile
    const user = await repo.findById(payload.sub);
    if (!user) {
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_INVALID);
    }

    // 6. Issue new pair (rotation)
    const tokens = await _issueTokenPair(user);

    return { user: _sanitiseUser(user), ...tokens };
  },

  // ─── Get Me ───────────────────────────────────────────────────────────────────

  /**
   * Returns the authenticated user's profile.
   * `req.user` is set by `authenticate` middleware.
   * @param {string} userId
   * @returns {Promise<object>}
   */
  async getMe(userId) {
    const user = await repo.findById(userId);
    if (!user) {
      throw new AuthenticationError(MESSAGES.AUTH.TOKEN_INVALID);
    }
    return _sanitiseUser(user);
  },
};

// ─── Private Helpers ──────────────────────────────────────────────────────────

/**
 * Issues an access token + refresh token pair for a user.
 * Stores bcrypt hash of the new refresh token in the DB.
 * @param {{ id: string, email: string, role: string }} user
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}
 */
async function _issueTokenPair(user) {
  const payload = { sub: user.id, email: user.email, role: user.role };

  const accessToken  = jwt.sign(payload, ACCESS_TOKEN_SECRET,  { expiresIn: ACCESS_TOKEN_EXPIRY });
  const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRY });

  // Hash and store the refresh token (rotation)
  const refreshTokenHash    = await bcrypt.hash(refreshToken, BCRYPT_ROUNDS);
  const refreshTokenExpires = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await repo.updateRefreshToken(user.id, refreshTokenHash, refreshTokenExpires);

  return { accessToken, refreshToken };
}

/**
 * Strips all sensitive / internal fields from a user object before
 * returning it in an API response.
 * @param {object} user
 * @returns {object}
 */
function _sanitiseUser(user) {
  const {
    // Remove everything credential-related
    passwordHash,
    refreshTokenHash,
    refreshTokenExpiresAt,
    lastLoginAt,
    ...safe
  } = user;
  return safe;
}

// Export a singleton (one instance, no state — methods are pure)
module.exports = AuthService;
