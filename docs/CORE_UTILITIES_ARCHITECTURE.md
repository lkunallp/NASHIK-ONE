# Nashik One — Core Utilities Architecture (Phase 2.5)

## Overview
Phase 2.5 establishes the shared infrastructure skeleton that **every future module** builds on. No business logic lives here — only reusable tools, conventions, and patterns.

---

## Folder Structure

```text
backend/src/
│
├── constants/
│   ├── httpStatus.js       # HTTP status code constants (no magic numbers)
│   ├── roles.js            # User role constants + hasRole() helper
│   ├── complaintStatus.js  # Complaint status constants + isTerminal() helper
│   ├── departments.js      # Department constants + display labels
│   └── messages.js         # Standard API response message strings
│
├── utils/
│   ├── ApiResponse.js      # Standardised JSON response factory
│   ├── asyncHandler.js     # Wraps async route handlers — no try/catch needed
│   ├── logger.js           # Structured logger (colour dev / plain prod)
│   ├── pagination.js       # Pagination param parser + meta builder
│   └── validator.js        # Fluent field-level validator (throws ValidationError)
│
├── errors/
│   ├── AppError.js         # Base error class (all custom errors extend this)
│   ├── ValidationError.js  # 400 — bad request input
│   ├── AuthenticationError.js # 401 — missing/invalid token
│   ├── AuthorizationError.js  # 403 — insufficient role
│   ├── NotFoundError.js    # 404 — resource not found
│   ├── ConflictError.js    # 409 — uniqueness violation
│   └── DatabaseError.js    # 500 — wraps raw Drizzle/postgres errors
│
├── middleware/
│   ├── errorHandler.js     # Global error formatter (AppError → JSON)
│   └── notFound.js         # 404 catch-all
│
└── routes/
    └── v1/
        └── index.js        # Versioned API router (/api/v1/*)
```

---

## Error Flow

```
Route Handler (throws AppError subclass)
  │
  └─▶ asyncHandler catches rejection
        └─▶ next(err) called
              └─▶ errorHandler.js receives err
                    ├─ Is AppError? → serialise via err.toJSON(isDev) → res.json
                    └─ Unknown?    → log internally → generic 500 to client
```

**Key rule**: Never throw raw `new Error()`. Always throw one of the typed subclasses so the error handler knows the correct HTTP status code and error code without guessing.

---

## Response Flow

```
Controller
  └─▶ ApiResponse.success(res, message, data)
        └─▶ res.status(200).json({ success: true, message, data, meta })

Controller
  └─▶ ApiResponse.paginated(res, message, data, paginationMeta)
        └─▶ res.status(200).json({ success: true, message, data, meta: { total, page, ... } })

ErrorHandler
  └─▶ ApiResponse.error(res, message, 4xx, code, errors)
        └─▶ res.status(4xx).json({ success: false, message, code, errors })
```

---

## Logger Flow

```
createLogger('ModuleName') → returns { debug, info, warn, error }

Development:
  2026-07-29T17:50:49.178Z [INFO ] [ModuleName] Message | { meta }
  (colour-coded via ANSI codes)

Production:
  2026-07-29T17:50:49.178Z [INFO ] [ModuleName] Message | { meta }
  (plain text — forward to Datadog / CloudWatch / etc.)
```

---

## Middleware Execution Order

```
Request arrives
  │
  ├── 1. helmet()           Security headers
  ├── 2. cors()             Cross-origin requests
  ├── 3. rateLimit()        IP-based throttle on /api/*
  ├── 4. morgan()           HTTP access log (→ logger.info)
  ├── 5. express.json()     Body parser (10kb limit)
  ├── 6. express.urlencoded Body parser
  ├── 7. cookieParser()     Cookie header parsing
  ├── 8. compression()      Gzip response body
  │
  ├── 9. /api/v1 router     Route matching
  │      └── asyncHandler wraps every async handler
  │
  ├──10. notFound.js        All unmatched routes → 404 ApiResponse
  └──11. errorHandler.js    All errors → standardised JSON
```

---

## API Versioning Strategy

- All endpoints live under `/api/v1/`.
- When a breaking change is required, mount a new `/api/v2/` router **without removing v1**.
- Each version's router is a self-contained file under `src/routes/vN/index.js`.
- Health endpoints follow the same versioning: `/api/v1/health`, `/api/v1/health/database`.

---

## Future Extension Plan

| Phase | What will use these utilities |
|---|---|
| 3.0 Auth | `AuthenticationError`, `ConflictError`, `asyncHandler`, `ApiResponse`, `Validator`, `logger` |
| 4.0 RBAC | `AuthorizationError`, `ROLES`, `hasRole()` |
| 5.0 Complaints | `NotFoundError`, `complaintStatus`, `departments`, `pagination`, `asyncHandler` |
| 6.0 Cloudinary | `DatabaseError`, `asyncHandler`, `ApiResponse.created` |
| 7.0 AI | `DatabaseError`, `asyncHandler`, `logger` |
| 8.0 Notifications | `notificationTypeEnum`, `asyncHandler`, `ApiResponse.success` |

All future modules **import** from these layers — they never re-implement logging, error handling, or response formatting.
