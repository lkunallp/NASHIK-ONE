'use strict';

const AuthService   = require('../services/AuthService');
const AuthValidator = require('../validators/AuthValidator');
const asyncHandler  = require('../../utils/asyncHandler');
const ApiResponse   = require('../../utils/ApiResponse');
const MESSAGES      = require('../../constants/messages');

// ─── Cookie Config ────────────────────────────────────────────────────────────
const IS_PROD = process.env.NODE_ENV === 'production';
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure:   IS_PROD,
  sameSite: 'lax',
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days in ms
  path:     '/api/v1/auth',           // Restrict cookie to auth routes only
};

/**
 * AuthController
 *
 * HTTP layer only — parses requests, delegates to AuthService, sends responses.
 * All handlers are wrapped with asyncHandler so errors forward to errorHandler.
 */
const AuthController = {
  // ─── POST /api/v1/auth/register ───────────────────────────────────────────────

  register: asyncHandler(async (req, res) => {
    AuthValidator.validateRegister(req.body);

    const { name, email, password } = req.body;
    const { user, accessToken, refreshToken } = await AuthService.register({ name, email, password });

    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    return ApiResponse.created(res, MESSAGES.AUTH.REGISTER_SUCCESS, { user, accessToken });
  }),

  // ─── POST /api/v1/auth/login ──────────────────────────────────────────────────

  login: asyncHandler(async (req, res) => {
    AuthValidator.validateLogin(req.body);

    const { email, password } = req.body;
    const { user, accessToken, refreshToken } = await AuthService.login({ email, password });

    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    return ApiResponse.success(res, MESSAGES.AUTH.LOGIN_SUCCESS, { user, accessToken });
  }),

  // ─── POST /api/v1/auth/logout ─────────────────────────────────────────────────

  logout: asyncHandler(async (req, res) => {
    // req.user is set by authenticate middleware
    await AuthService.logout(req.user.id);

    // Clear the HttpOnly cookie
    res.clearCookie('refreshToken', { ...REFRESH_COOKIE_OPTIONS, maxAge: 0 });
    return ApiResponse.success(res, MESSAGES.AUTH.LOGOUT_SUCCESS);
  }),

  // ─── POST /api/v1/auth/refresh ────────────────────────────────────────────────

  refresh: asyncHandler(async (req, res) => {
    // req.refreshToken is set by verifyRefreshToken middleware
    const { user, accessToken, refreshToken } = await AuthService.refreshTokens(req.refreshToken);

    // Rotate the cookie with the new refresh token
    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    return ApiResponse.success(res, MESSAGES.AUTH.TOKEN_REFRESHED, { user, accessToken });
  }),

  // ─── GET /api/v1/auth/me ─────────────────────────────────────────────────────

  me: asyncHandler(async (req, res) => {
    // req.user.id is set by authenticate middleware
    const user = await AuthService.getMe(req.user.id);
    return ApiResponse.success(res, MESSAGES.SUCCESS, { user });
  }),
};

module.exports = AuthController;
