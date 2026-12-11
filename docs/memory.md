# Nashik One - Project Memory

## Project Summary
Nashik One is a centralized, AI-powered smart city portal connecting citizens with municipal departments. It features a decoupled architecture with a pure HTML/CSS/Vanilla JS frontend and a Node.js/Express.js backend utilizing PostgreSQL (Supabase) and Google Gemini AI.

## Current Version
v0.1.0

## Current Sprint
Sprint 3 (Documentation & Foundation Setup)

## Completed Features
- Built modular CSS design system from scratch without Tailwind.
- Built vanilla JS dynamic component injector.
- Built reusable HTML UI components (Navbar, Sidebar, Modals, Toasts).
- Built pure HTML pages for Auth, Citizen Dashboard, Complaints, Admin.
- Migrated backend architecture from Next.js to Express.js.
- Implemented robust JWT authentication (Login, Register, Auto-Refresh) via Supabase.
- Integrated Google Gemini 1.5 Flash for multi-modal AI complaint analysis.

## Current Folder Structure
```text
NASHIK-ONE/
├── docs/                 (Documentation Hub)
├── frontend/             (HTML/CSS/JS SPA)
└── backend/              (Express API)
```

## Current Pages
- `index.html` (Landing)
- `login.html`
- `register.html`
- `dashboard.html`
- `complaints.html`
- `complaint-details.html`
- `new-complaint.html`
- `department-dashboard.html`
- `admin.html`
- `profile.html`
- `notifications.html`
- `settings.html`
- `404.html`

## Current Components
- `navbar.html`, `sidebar.html`, `footer.html`, `modal.html`, `toast.html`, `loader.html`, `breadcrumb.html`, `pagination.html`, `empty-state.html`

## Completed APIs
- `POST /api/auth/login`
- `POST /api/auth/register`
- `POST /api/auth/refresh`
- `GET /api/complaints`
- `POST /api/complaints`
- `GET /api/complaints/:id`
- `GET /api/dashboard/stats`
- `GET /api/profile`
- `GET /api/notifications`

## Database Tables
- `users`
- `complaints`
- `complaint_updates`
- `complaint_assignments`
- `complaint_verifications`
- `ai_analysis`

## Known Issues
- Image uploading to Cloudinary is not yet implemented (Sprint 7).
- Google Maps picker is not yet implemented (Sprint 7).
- Department dashboard UI is a placeholder.

## Pending Tasks
- Implement Cloudinary upload endpoint.
- Integrate Google Maps UI for location picking.
- Build out complete Admin and Staff dashboard interfaces.
- Finalize notification database schema and polling logic.

## Future Ideas
- Mobile apps.
- Multi-lingual support.

## Technical Decisions
- **Express.js Migration**: Moved away from Next.js to ensure a strict decoupled REST API architecture to interface easily with the pure HTML frontend.
- **JWT Architecture**: Using standard Bearer tokens managed in `localStorage` with a silent refresh queue inside `api.js`.
- **Gemini AI**: Enforcing `application/json` mime-type response for strict DB compatibility.

## Important Notes
- Always serve the frontend using a local web server (e.g., `python3 -m http.server 8000`) to avoid CORS/file protocol restrictions.
- Backend runs on `http://localhost:5000`.

## Next Task
Await user instruction for Sprint 4 (likely Map/Media integration or Staff portals).

## Current Progress %
40%

## Change Log History
*(Appended sequentially)*

### Date: 2026-07-26
- **Task Completed**: Initial Project Documentation Setup
- **Files Created**: `docs/prd.md`, `docs/architecture.md`, `docs/design.md`, `docs/phases.md`, `docs/rules.md`, `docs/memory.md`, `docs/changelog.md`
- **Files Modified**: None
- **Architecture Changes**: Formalized the documentation-driven workflow.
- **Important Decisions**: Documentation is the single source of truth. `memory.md` must be updated after every task.
### Date: 2026-07-26 (Task 2)
- **Task Completed**: Phase 0.1 - Frontend Project Foundation
- **Files Created**: `frontend/README.md`, `frontend/assets/js/utils.js`, `frontend/assets/js/theme.js`
- **Files Modified**: `docs/phases.md`, `docs/memory.md`, `docs/changelog.md`
- **Architecture Changes**: Formalized frontend directory structure and core script placeholders.
- **Important Decisions**: Added standard `utils.js` for debouncing/formatting and `theme.js` for dark mode persistence.
### Date: 2026-07-26 (Task 3)
- **Task Completed**: Phase 0.2 - Reusable Components
- **Files Created**: `frontend/components/skeleton-loader.html`, `frontend/components/theme-switch.html`
- **Files Modified**: `frontend/assets/js/app.js`, `frontend/components/navbar.html`, `frontend/assets/css/components.css`
- **Architecture Changes**: Enhanced `app.js` with recursive component injection to support nested components (e.g., Theme Switch inside Navbar).
- **Important Decisions**: Extracted theme-switch into its own component to strictly follow DRY rules.
### Date: 2026-07-26 (Task 4)
- **Task Completed**: Phase 0.3 - Complete Design System
- **Files Created**: `frontend/components.html`
- **Files Modified**: `frontend/assets/css/components.css`, `docs/phases.md`, `docs/memory.md`, `docs/changelog.md`
- **Architecture Changes**: Unified all UI states into the CSS framework, ensuring no component relies on inline styles.
- **Important Decisions**: Created a dedicated `components.html` as a living style guide for all future development. Added Alerts CSS block.
### Date: 2026-07-26 (Task 5)
- **Task Completed**: Project Cleanup & Repository Preparation
- **Files Created**: `.gitignore`, `README.md`, `LICENSE`, `PROJECT_STRUCTURE.md`, `PROJECT_HEALTH_REPORT.md`
- **Files Deleted**: `nashik-one/` (old Next.js folder), `.DS_Store`, `*.log`, `style.css`
- **Files Modified**: `docs/memory.md`, `docs/phases.md`, `docs/changelog.md`
- **Architecture Changes**: Complete removal of legacy frameworks. Fully decoupled architecture is now pristine.
- **Important Decisions**: Initialized Git repository to comply with Rule 8. Established root-level documentation files for repository standard compliance.
- **Next Task**: Await instructions for the next phase.

### Date: 2026-07-29 (Task 6)
- **Task Completed**: Bug Fix Sprint – Frontend Foundation Repair
- **Files Created**: `docs/FRONTEND_FIX_REPORT.md`
- **Files Modified**: `frontend/*.html`, `frontend/components/*.html`, `frontend/assets/js/app.js`
- **Architecture Changes**: Enforced Live Server compatibility.
- **Important Decisions**: Removed absolute paths (`/assets/...`, `/components/...`, `/page.html`) to ensure the frontend application is portable and works under Live Server (127.0.0.1:5500).
- **Next Task**: Await instructions for the next phase.

### Date: 2026-07-29 (Task 7)
- **Task Completed**: Define Team Structure & Git Workflow
- **Files Created**: `docs/team.md`
- **Files Modified**: `docs/rules.md`
- **Architecture Changes**: None.
- **Important Decisions**: Formalized the team members (Kunal, Khushi, Vaishnavi), their specific responsibilities, and established strict Git branch workflow rules (no direct commits to main, test before push).
- **Next Task**: Await instructions for the next phase.

### Date: 2026-07-29 (Task 8)
- **Task Completed**: Define Daily Development Workflow
- **Files Created**: None.
- **Files Modified**: `docs/team.md`, `docs/rules.md`
- **Architecture Changes**: None.
- **Important Decisions**: Formalized the 8-step daily development workflow and added a strict rule against modifying other team members' files without discussion.
- **Next Task**: Await instructions for the next phase.

### Date: 2026-07-29 (Task 9)
- **Task Completed**: Backend Phase 1.0 (Infrastructure Foundation)
- **Files Created**: `backend/src/app.js`, `backend/src/server.js`, `backend/src/config/env.js`, `backend/.env.example`, `docs/BACKEND_ARCHITECTURE.md`, `docs/BACKEND_REPORT.md`
- **Files Modified**: `backend/package.json`
- **Architecture Changes**: Initialized complete Express.js infrastructure in JavaScript with global middleware (Helmet, CORS, Morgan, Compression, Rate Limiter) and created decoupled layer folders (`routes`, `controllers`, `services`, `repositories`, `middleware`, `validators`, `utils`, `uploads`).
- **Important Decisions**: Adopted JavaScript (`.js`) over TypeScript for the backend as per explicit user instructions, updating NPM scripts accordingly. Omitted `express-mongo-sanitize` as PostgreSQL/Drizzle is immune to NoSQL injection.
- **Next Task**: Await instructions for the next phase.
### Date: 2026-07-29 (Task 10)
- **Task Completed**: Backend Phase 2.0 — Database Foundation
- **Files Created**: `backend/src/database/connection.js`, `backend/src/database/schema/index.js`, `backend/src/repositories/BaseRepository.js`, `docs/DATABASE_ARCHITECTURE.md`, `docs/DATABASE_REPORT.md`
- **Files Modified**: `backend/src/app.js` (added `/api/health/database` route), `backend/src/server.js` (added `DatabaseManager.connect()` + graceful shutdown)
- **Architecture Changes**: Introduced the `DatabaseManager` singleton for connection pool management, Drizzle ORM schema in JavaScript, and the `BaseRepository` class for reusable CRUD.
- **Important Decisions**: Kept `server.js` resilient — DB connection failure is logged but does not prevent the server from starting. `BaseRepository` uses class inheritance so domain repos can extend cleanly.
- **Next Task**: Await instructions for Phase 3.0 (Authentication).

### Date: 2026-07-29 (Task 11)
- **Task Completed**: Backend Phase 2.5 — Core Utilities & Infrastructure
- **Files Created**: `src/constants/` (5 files), `src/utils/` (5 files), `src/errors/` (7 files), `src/middleware/errorHandler.js`, `src/middleware/notFound.js`, `src/routes/v1/index.js`, `docs/CORE_UTILITIES_ARCHITECTURE.md`, `docs/CORE_UTILITIES_REPORT.md`
- **Files Modified**: `src/app.js` (full rewrite — versioned router, new middleware), `src/server.js` (uses new logger)
- **Architecture Changes**: API versioned to `/api/v1/`. Standardised error hierarchy (AppError + 6 subclasses). Centralised ApiResponse factory. asyncHandler eliminates try/catch in routes. Structured logger replaces console.log.
- **Important Decisions**: `AppError.isOperational` flag separates known business errors from programmer bugs. Logger interface mirrors Winston so it can be swapped later with zero app code changes.
- **Next Task**: Await instructions for Phase 3.0 (Authentication).

### Date: 2026-07-29 (Task 12)
- **Task Completed**: Backend Phase 3.0 — Authentication & Authorization
- **Files Created**: `src/auth/repositories/AuthRepository.js`, `src/auth/services/AuthService.js`, `src/auth/controllers/AuthController.js`, `src/auth/middleware/AuthMiddleware.js`, `src/auth/validators/AuthValidator.js`, `src/routes/v1/auth.js`, `docs/AUTHENTICATION_ARCHITECTURE.md`, `docs/AUTHENTICATION_REPORT.md`
- **Files Modified**: `src/database/schema/index.js` (added nashik_user_credentials), `src/routes/v1/index.js` (mounted auth), `src/config/env.js` (added JWT_ACCESS_EXPIRY, JWT_REFRESH_EXPIRY)
- **Packages Installed**: `bcrypt@6.0.0`, `jsonwebtoken`
- **Architecture Changes**: JWT access + refresh token pair. Refresh token rotation. Credentials stored separately from user profile. Timing-attack mitigation on login. RBAC via authorize() + hasRole() hierarchy.
- **Important Decisions**: Credentials table is separate from users table (SRP). bcrypt hashes refresh tokens for server-side invalidation. Cookie path restricted to /api/v1/auth to reduce CSRF surface.
- **Next Task**: Await instructions for Phase 4.0 or resource API modules.


---

## Frontend Task 01 Update (2026-12-05)
- **Pages Implemented:** `index.html`, `services.html`, `login.html`, `register.html`, `forgot-password.html`, `dashboard.html`, `complaints.html`, `new-complaint.html`, `complaint-details.html`, `department-dashboard.html`, `admin.html`, `profile.html`, `notifications.html`, `settings.html`.
- **API Integration Status:**
  - **Connected to `/api/v1`:** `/auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/health`, `/health/database`.
  - **Demonstration Data (`assets/js/mock-store.js`):** Complaints, AI Triage classification, Department workflow queue, Super-Admin user/department oversight, Smart City Services (Transport, Bus, Parking, EV, Hotels, Emergency, Simhastha 2027), and Notifications.
- **Known Limitations:** Password reset email (`forgot-password.html`) and domain REST APIs are not yet implemented in `backend/src/routes/v1/index.js`; frontend falls back cleanly to `DemoStore` without faking backend persistence.

### Task 02 QA & Stabilization (2026-12-06)
- **Auth Contract Verified (`backend/src/auth/controllers/AuthController.js`):** `/api/v1/auth/register` expects `{ name, email, password }`; `/login` and `/refresh` return `{ user, accessToken }` with `refreshToken` HttpOnly cookie (`path: /api/v1/auth`).
- **Checks Passed:** 29/29 local HTTP `200 OK` checks (all 14 HTML pages + CSS/JS/components) and 12/12 `node --check` JS syntax checks.
- **Browser QA Status:** Live Chrome interactive/responsive QA was not completed (`chrome_devtools` MCP unavailable / interrupted by server restart).

### Task 03 — Real Complaint Management Backend (2026-12-06)
- **Schema & Migration:** `nashik_complaints` (`department_id`, `severity`, `priority`, `resolved_at`), `nashik_complaint_updates` (`previous_status`), migration `0002_complaint_management.sql`.
- **Endpoints (`/api/v1/complaints`):** `GET /stats`, `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `GET /:id/timeline`, `PATCH /:id/status`, `PATCH /:id/assign`.
- **Testing:** `node --test tests/complaints.test.js` passed against Express with an in-memory repository stub; live Supabase PostgreSQL persistence remains blocked until `SUPABASE_URL` and `SUPABASE_KEY` are configured in `backend/.env`.

### Task 03.1 — Supabase & JWT Preparation (2026-12-10)
- **JWT Configuration:** Generated independent 96-char hex `JWT_SECRET` and `JWT_REFRESH_SECRET` in `backend/.env` (verified ignored via `git check-ignore backend/.env`).
- **Database URI & Pooler Alignment:** Updated `backend/src/config/env.js`, `backend/src/database/connection.js`, `backend/src/server.js`, and `backend/.env.example` to support standard `DATABASE_URL` (`prepare: false` for Supabase transaction pooler port `6543`) as well as PostgreSQL `SUPABASE_URL`.
- **Frontend Port & CORS Alignment:** Updated `frontend/assets/js/config.js` default local API port to `5001` (matching `backend/.env` `PORT=5001`) and updated `backend/src/app.js` CORS to allow `credentials: true` in local development.
- **Migration Runner & Tests:** Added `backend/src/database/migrate.js` (`npm run migrate`) and `backend/tests/auth-and-health.test.js`; `npm test` passed (`auth-and-health.test.js` + `complaints.test.js`).
- **Blocker:** `DATABASE_URL` / `SUPABASE_URL` + `SUPABASE_KEY` are empty in `backend/.env`, so live PostgreSQL connection, migration execution, and real DB persistence remain `BLOCKED`.

### Premium Hybrid Frontend Update (2026-12-10)
- **Public Portal:** `frontend/index.html` and `frontend/services.html` now combine tourism-inspired Nashik destination discovery (Ramkund/Panchavati, Trimbakeshwar/Anjaneri, Vineyards, Pandavleni Caves, Simhastha 2027) with Smart City services and Citizen/Department/Admin dashboard entry points.
- **Verification:** `node --check` passed on all 13 JS files in `frontend/assets/js/`.

### Visual Upgrade & Admin Control Centre (2026-12-10)
- **Visual Assets:** 11 local SVG heritage & service assets in `frontend/assets/images/` (no external stock URLs).
- **Admin Control Centre (`admin.html`, `admin.js`):** 9-section sidebar + dedicated admin header + Overview, Complaints (10-column table + filters/pagination), Departments, Users (all 5 roles), Ward Management (pending GIS integration notice), CSS/SVG Analytics, Emergency Reports, System Activity, and Settings.
- **Verification:** `node --check` passed on all 13 frontend JS files; `backend` `npm test` passed `2/2` suites. Live Chrome responsive screenshots (`1440px`–`360px`) remain `NOT TESTED` in this turn.

### Image & Navbar Fix (2026-12-10)
- **WebP Assets Installed:** `hero-nashik-godavari.webp` (244 KB), `dest-panchavati.webp` (80 KB), `dest-trimbakeshwar.webp` (97 KB), `dest-vineyards.webp` (91 KB), `dest-pandavleni.webp` (127 KB) in `frontend/assets/images/`.
- **Service Visuals:** 6 local SVG service cards (`srv-transport.svg`, `srv-ev.svg`, `srv-parking.svg`, `srv-complaints.svg`, `srv-hotels.svg`, `srv-emergency.svg`).
- **HTTP & JS Verification:** All 11 image assets and `index.html` returned `200 OK` on `127.0.0.1:3000`; `node --check` passed on all 13 JS files.

### Local Image Asset Management (2026-12-10)
- **Directory Structure:** `frontend/assets/images/{hero,destinations,services,icons}/` (12 verified WebP/PNG files).
- **Root Cause Fixed:** `DemoStore.getDestinations()` previously read stale `destinations` objects from `localStorage` (`nashik_one_demo_v1`); updated to always return `SEED.destinations`.
- **Caching:** Added `frontend/vercel.json` immutable cache headers for `/assets/images/*`.

### Task 04 — Live Supabase Migration & Persistence Verified (2026-12-10)
- **Migrations Applied:** `0001_initial_schema.sql`, `0002_complaint_management.sql` tracked in `schema_migrations`.
- **Live Schema:** All 12 `nashik_*` tables + `schema_migrations`, FKs, and indexes verified via `information_schema` & `pg_indexes`.
- **Live E2E Persistence:** `tests/live-supabase.e2e.js` passed against live Supabase (`201` register/create, `200` login/list/detail/timeline/status updates, `resolved_at` & 3 history rows verified in PG, server restart retrieval, `403` cross-citizen & citizen-status rejections, isolated test cleanup).

### Date: 2026-12-10 (Task 05 — Department & Admin Backend)
- **Task Completed**: Implemented `/api/v1/departments` and `/api/v1/admin` backend modules and connected `department-dashboard.html` and `admin.html` to live PostgreSQL/Supabase APIs.
- **Schema Notes**: `nashik_users` has `role` and `isVerified` (no `isActive`/suspension column), so user governance supports `PATCH /api/v1/admin/users/:id/role` rather than account suspension in live mode; `GET /api/v1/admin/activity` queries `nashik_complaint_updates`.
- **Verification**: `npm test` (8/8 tests passing) and `node tests/live-dept-admin.e2e.js` (PASS against Mumbai Supabase).
- **Live Authenticated Browser QA (2026-12-10)**: Verified `http://127.0.0.1:3000` backed by `http://localhost:5001/api/v1` and live Supabase PostgreSQL with Demo Mode off:
  - `401`/`403` guards (`citizen` & unauthenticated) -> **PASS**
  - `department_operator` (`department-dashboard.html` queue, filters, KPIs, live `pending -> in_progress` status update, desktop & `390x844` mobile overflow check) -> **PASS**
  - `super_admin` (`admin.html` Overview, Complaints, Departments, Users, Activity, `API Online (development) • Live`) -> **PASS** (`admin.html` `evaluate_script` layout overflow check **BLOCKED** by 60s tool-approval timeout)
  - App console/network errors: `0` app JS errors and `0` failed app requests.

### Date: 2026-12-10 (Task 06 — Gemini AI Intelligence Integration)
- **Task Completed**: Implemented the Gemini AI complaint intelligence backend (`/api/v1/ai`), additive migration `0003_ai_analysis.sql`, non-blocking complaint submission integration, human review workflow, and frontend AI UI integration (`new-complaint.html`, `complaint-details.html`, `department-dashboard.html`, `admin.html`).
- **Verification**:
  - `npm test`: **19/19 PASS** (mocked Gemini provider covering valid JSON, invalid JSON, timeout, 429 rate-limit, missing API key, fake department rejection, emergency-safety sanitization, deduplication, RBAC, and human review).
  - `node tests/live-ai.e2e.js`: **PASS** against live Mumbai Supabase (`0003_ai_analysis.sql` applied; non-blocking fallback persisted and human review verified).
  - **Live Gemini API**: **BLOCKED** (`GEMINI_API_KEY` is not yet configured in `backend/.env`; deterministic fallback active).
- **Task 06 Final Browser QA (2026-12-10)**: Verified `new-complaint.html`, `complaint-details.html`, `department-dashboard.html`, and `admin.html` in LIVE mode (`http://127.0.0.1:3000` + `http://localhost:5001/api/v1` + Mumbai Supabase; `nashik_demo_mode: null`):
  - Added cache-busting `?v=20261210` to `api.js` and `complaints.js` in `new-complaint.html` and `complaint-details.html` after browser QA caught stale cached JS.
  - Live `GEMINI_API_KEY` is configured (`gemini-2.0-flash`) and reached Google Gemini API, which returned `429` (`AI_RATE_LIMITED`); deterministic fallback (`Fallback Triage`) activated cleanly and persisted to `nashik_complaint_ai_analysis` without falsely claiming Gemini succeeded.
  - All 4 pages passed desktop (`1440x900`) and mobile (`390x844`) layout overflow checks (`scrollWidth <= innerWidth`), `403` cross-department rejection, citizen reasoning privacy, staff Accept/Correct review, and Admin AI metrics with `0` app JS errors.

### Date: 2026-12-10 (Task 07 — Notification & Communication System)
- **Task Completed**: Implemented database-backed notifications (`/api/v1/notifications`), additive migration `0004_notifications.sql`, complaint & AI event triggers, user preferences (`nashik_notification_preferences`), optional `EmailProvider` abstraction, and frontend integration (`notifications.html`, `notifications.js`, `app.js` navbar badge, `dashboard.html` Recent Notifications).
- **Verification**:
  - `npm test`: **27/27 PASS** (includes `backend/tests/notifications.test.js`).
  - `node tests/live-notifications.e2e.js`: **PASS** against live Mumbai Supabase (submission, assignment, status change, critical AI deduplication, 403 cross-user denial, read/unread counts, preferences).
  - **Live Browser QA**: **PASS** (`dashboard.html` `#nav-notif-count` badge + Recent Notifications, `notifications.html` filters/Mark Read/Mark All Read/Preferences/complaint links, desktop `1440x900` and mobile `390x844` overflow checks, 0 app JS errors).
  - **Live Email Delivery**: **BLOCKED** (disabled/unconfigured by default; mocked `EmailProvider` verified in unit tests).

### Date: 2026-12-10 (Task 08 — Smart City Services Platform)
- **Task Completed**: Implemented the 6-module Smart City Services platform (`Nashik Citilinc`, `Hotels & Accommodation`, `Parking Management`, `EV Charging`, `Emergency Services`, `Simhastha 2027 Foundation`), migration `0005_smart_city_services.sql`, `/api/v1/services/*` APIs, dedicated frontend pages, and Admin directory management.
- **Verification**:
  - `npm test`: **31/31 PASS** (includes `backend/tests/services.test.js`).
  - `node tests/live-services.e2e.js`: **PASS** against live Mumbai Supabase.
  - **Live Browser QA**: **PASS** across `services.html`, `bus-services.html`, `hotels.html`, `parking.html`, `ev-charging.html`, `emergency-services.html`, and `simhastha.html` on desktop (`1440x900`) and mobile (`390x844`) with `0` app JS errors.
  - **Blocked External Integrations**: Citilinc real-time bus GPS/ticketing, live parking telemetry, live EV network occupancy, and official Simhastha 2027 government schedule feeds (integration-ready static directories only).

### Date: 2026-12-10 (Task 09 — Location Intelligence & Google Maps Integration)
- **Task Completed**: Implemented `GET /api/v1/services/nearby` (Haversine distance sorting & coordinate validation), strict `lat`/`lng` bounds validation on complaint submission, reusable `location.js`, `maps.js`, and `nearby-services.js`, `location.html`, `nearby-services.html`, emergency nearby sorting, Simhastha location links, and complaint location selection on `new-complaint.html`.
- **Verification**:
  - `npm test`: **36/36 PASS** (includes `backend/tests/location.test.js`).
  - `node tests/live-location.e2e.js`: **PASS** against Mumbai Supabase.
  - **Live Browser QA**: `location.html`, `nearby-services.html`, `emergency-services.html`, and `simhastha.html` **PASS** across `1440x900`, `768x1024`, `390x844`, and `360x800` with `0` app JS errors; `new-complaint.html` **PASS** on `1440x900` (`768x1024`, `390x844`, `360x800` overflow checks `NOT TESTED` due to `evaluate_script` timeout).
  - **Live Google Maps JS**: **BLOCKED** (`GOOGLE_MAPS_API_KEY` not configured; graceful fallback verified).
  - **Interactive Browser Geolocation Prompt**: **NOT TESTED** (verified geolocation is not auto-requested on load).
