# Nashik One — Authentication Architecture (Phase 3.0)

## Overview
Phase 3.0 implements a complete, production-ready JWT-based authentication system with RBAC. It is built entirely on top of the Phase 2.0/2.5 infrastructure — no utilities are duplicated.

---

## Folder Structure

```text
backend/src/
│
├── auth/
│   ├── controllers/
│   │   └── AuthController.js   # HTTP layer — parse, validate, respond
│   ├── services/
│   │   └── AuthService.js      # Business logic — register, login, refresh, logout
│   ├── repositories/
│   │   └── AuthRepository.js   # DB queries — extends BaseRepository
│   ├── middleware/
│   │   └── AuthMiddleware.js   # authenticate(), authorize(), verifyRefreshToken()
│   └── validators/
│       └── AuthValidator.js    # Input schemas using existing Validator utility
│
├── database/schema/index.js    # Extended: nashik_user_credentials table added
│
└── routes/v1/
    ├── index.js                # Mounts authRouter at /auth
    └── auth.js                 # All 5 auth endpoints
```

---

## Token Strategy

| Token | Location | Storage (server) | Expiry | Secret |
|---|---|---|---|---|
| **Access Token** | `Authorization: Bearer` header | Not stored | 15 minutes | `JWT_SECRET` |
| **Refresh Token** | `refreshToken` HttpOnly cookie | bcrypt hash in DB | 7 days | `JWT_REFRESH_SECRET` |

### Rationale
- **Short-lived access tokens** limit the damage window if a token is leaked.
- **Refresh tokens stored as bcrypt hashes** means even a DB breach cannot be used to re-authenticate.
- **Refresh token rotation** — each refresh issues a completely new pair; the old token is immediately invalidated.
- **Token reuse detection** — if a refresh token hash doesn't match, the server invalidates the session entirely (possible theft indicator).

---

## Authentication Flow

```
POST /api/v1/auth/register
  AuthController.register
    │
    ├─▶ AuthValidator.validateRegister()  → throws ValidationError on failure
    ├─▶ AuthService.register()
    │     ├─ findByEmail()               → throws ConflictError if duplicate
    │     ├─ bcrypt.hash(password, 12)
    │     ├─ repo.createWithCredentials() (DB transaction: users + user_credentials)
    │     └─ _issueTokenPair()           → stores bcrypt(refreshToken) in DB
    └─▶ ApiResponse.created()           → sets HttpOnly refreshToken cookie

POST /api/v1/auth/login
  AuthController.login
    │
    ├─▶ AuthValidator.validateLogin()
    ├─▶ AuthService.login()
    │     ├─ findByEmailWithCredentials() (JOIN query)
    │     ├─ bcrypt.compare(password, hash)  — ALWAYS runs, even if user not found
    │     │   (prevents email enumeration via timing attack)
    │     └─ _issueTokenPair()           → rotates refresh token in DB
    └─▶ ApiResponse.success()           → sets HttpOnly refreshToken cookie

POST /api/v1/auth/refresh
  verifyRefreshToken middleware        → reads cookie, attaches to req.refreshToken
  AuthController.refresh
    │
    ├─▶ AuthService.refreshTokens()
    │     ├─ jwt.verify(token, REFRESH_SECRET)
    │     ├─ repo.getCredentials(userId)
    │     ├─ Check DB expiry
    │     ├─ bcrypt.compare(token, storedHash) → reuse detection
    │     └─ _issueTokenPair()           → issues NEW pair (rotation)
    └─▶ ApiResponse.success()           → sets new HttpOnly cookie

GET /api/v1/auth/me
  authenticate middleware              → verifies Bearer token, sets req.user
  AuthController.me
    └─▶ AuthService.getMe(userId)      → fetches sanitised profile

POST /api/v1/auth/logout
  authenticate middleware              → must be logged in to log out
  AuthController.logout
    ├─▶ AuthService.logout(userId)     → nullifies refreshTokenHash in DB
    └─▶ res.clearCookie('refreshToken')
```

---

## RBAC — Role-Based Access Control

```
authorize('super_admin')                    → only super_admin
authorize('department_admin', 'super_admin') → department_admin OR super_admin
authorize('citizen')                        → any authenticated user
```

`hasRole(userRole, requiredRole)` from `constants/roles.js` checks the hierarchy:
```
citizen < tourist < department_operator < department_admin < super_admin
```

So `authorize('department_operator')` also permits `department_admin` and `super_admin`.

**Usage in routes:**
```js
router.get('/admin/stats', authenticate, authorize('super_admin'), handler);
router.get('/department/cases', authenticate, authorize('department_operator'), handler);
router.get('/profile', authenticate, handler);  // any role
```

---

## Database Schema

### `nashik_users` (existing)
Profile data: id, name, email, role, isVerified, etc.

### `nashik_user_credentials` (new — Phase 3.0)
| Column | Type | Purpose |
|---|---|---|
| `user_id` | uuid (PK, FK) | References `nashik_users.id` |
| `password_hash` | text | bcrypt hash (cost factor 12) |
| `refresh_token_hash` | text | bcrypt hash of latest refresh token |
| `refresh_token_expires_at` | timestamptz | DB-level expiry check |
| `last_login_at` | timestamptz | Audit trail |

The credentials table is **always loaded separately** from the user profile — it is never included in `ApiResponse` output.

---

## Cookie Configuration

| Property | Development | Production |
|---|---|---|
| `httpOnly` | ✅ | ✅ |
| `secure` | ❌ | ✅ (HTTPS only) |
| `sameSite` | `lax` | `lax` |
| `maxAge` | 7 days | 7 days |
| `path` | `/api/v1/auth` | `/api/v1/auth` |

---

## Security Measures

| Threat | Mitigation |
|---|---|
| Brute-force login | Auth-specific rate limiter (20 req / 15 min per IP) |
| Email enumeration | `bcrypt.compare()` always runs — constant-time response |
| Stolen refresh token | Hash stored in DB; reuse detection invalidates session |
| XSS token theft | Refresh token in HttpOnly cookie — inaccessible to JS |
| CSRF | `SameSite=lax` + short-lived access tokens |
| Plaintext password storage | bcrypt hash with cost factor 12 |
| JWT secret hardcoding | Read exclusively from `.env` via `config/env.js` |

---

## Error Handling (via existing error classes)

| Scenario | Error Class | HTTP |
|---|---|---|
| Missing / invalid fields | `ValidationError` | 400 |
| Duplicate email | `ConflictError` | 409 |
| Wrong password / no user | `AuthenticationError` | 401 |
| Expired access token | `AuthenticationError` | 401 |
| Invalid refresh token | `AuthenticationError` | 401 |
| Insufficient role | `AuthorizationError` | 403 |
| DB failure at registration | `DatabaseError` | 500 |

All errors flow through `errorHandler.js` → standardised `ApiResponse` format.
