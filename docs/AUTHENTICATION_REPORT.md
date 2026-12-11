# AUTHENTICATION REPORT — Phase 3.0

## Files Created

| File | Purpose |
|---|---|
| `src/auth/repositories/AuthRepository.js` | Data access — extends BaseRepository; findByEmail, createWithCredentials, updateRefreshToken |
| `src/auth/services/AuthService.js` | Business logic — register, login, logout, refreshTokens, getMe |
| `src/auth/controllers/AuthController.js` | HTTP layer — validates, delegates to service, sets cookies |
| `src/auth/middleware/AuthMiddleware.js` | authenticate(), authorize(), verifyRefreshToken() |
| `src/auth/validators/AuthValidator.js` | Input validation using existing Validator utility |
| `src/routes/v1/auth.js` | 5 endpoints with correct middleware chains + auth rate limiter |

## Files Modified

| File | Change |
|---|---|
| `src/database/schema/index.js` | Added `nashik_user_credentials` table |
| `src/routes/v1/index.js` | Mounted auth router at `/auth` |
| `src/config/env.js` | Added `JWT_ACCESS_EXPIRY`, `JWT_REFRESH_EXPIRY`, `NODE_ENV` exports |

## Packages Installed

| Package | Purpose |
|---|---|
| `bcrypt@6.0.0` | Password hashing (cost factor 12) |
| `jsonwebtoken` | JWT signing and verification |

---

## API Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | None | Create citizen account |
| POST | `/api/v1/auth/login` | None | Authenticate and issue tokens |
| POST | `/api/v1/auth/logout` | Bearer token | Invalidate refresh token |
| POST | `/api/v1/auth/refresh` | HttpOnly cookie | Rotate token pair |
| GET | `/api/v1/auth/me` | Bearer token | Get own profile |

---

## Test Results

| Test | Expected | Result |
|---|---|---|
| `POST /register` valid data (no DB) | `500 DatabaseError` | ✅ `{ success: false, code: "INTERNAL_ERROR" }` |
| `POST /register` bad input | `400 ValidationError` | ✅ `{ code: "VALIDATION_ERROR", errors: [...] }` |
| `POST /login` empty body | `400 ValidationError` | ✅ Both fields required |
| `GET /me` no token | `401 AuthenticationError` | ✅ `{ code: "AUTHENTICATION_ERROR" }` |
| `GET /me` invalid token | `401 AuthenticationError` | ✅ `{ message: "Invalid or malformed token." }` |
| `POST /refresh` no cookie | `401 AuthenticationError` | ✅ `{ message: "Your session has expired..." }` |
| `GET /nonexistent` | `404 NOT_FOUND` | ✅ `{ code: "NOT_FOUND" }` |

> Full register → login → protected → refresh → logout flow requires live Supabase credentials in `.env`.

---

## Architecture Decisions

| Decision | Reason |
|---|---|
| Credentials table separate from users | SRP — profile data vs security data. Easier to audit and rotate. |
| bcrypt hash stored for refresh token | Even a full DB dump cannot be used to re-authenticate |
| `bcrypt.compare()` runs always | Prevents email enumeration via response-timing analysis |
| Refresh token path restricted to `/api/v1/auth` | Cookie is not sent to `/api/v1/complaints` etc. — reduces attack surface |
| `asyncHandler` wraps all handlers | Zero try/catch in the controller — errors flow to `errorHandler.js` |
| `authorize()` uses `hasRole()` hierarchy | `authorize('department_operator')` also permits admins — no repetition |

---

## Status
✅ **Phase 3.0 Complete** — Ready for Phase 4.0 (RBAC enforcement on resource endpoints)

> **Next step for production**: Fill in `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SUPABASE_URL`, and `SUPABASE_KEY` in `.env`, then run the Drizzle migration to create `nashik_user_credentials` in Supabase.
