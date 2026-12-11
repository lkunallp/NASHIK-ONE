# Nashik One - Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).



## [v0.9.0] - 2026-12-10
### Added & Integrated (Task 09 — Location Intelligence & Google Maps Integration)
- Added `backend/src/services/utils/geo.js` (`isValidCoordPair`, `haversineDistanceKm`), `GET /api/v1/services/nearby` (`lat`, `lng`, `radius`, `category`, `search`, `limit`), and strict `lat`/`lng` bounds validation in `ComplaintValidator.js`.
- Created reusable frontend modules `frontend/assets/js/location.js`, `frontend/assets/js/maps.js` (with graceful fallback when `GOOGLE_MAPS_API_KEY` is unconfigured), and `frontend/assets/js/nearby-services.js`.
- Created `frontend/location.html` and `frontend/nearby-services.html`, and enhanced `emergency-services.html`, `simhastha.html`, and `new-complaint.html` (explicit user-initiated location attachment, never auto-requested).
- Added `backend/tests/location.test.js` (36/36 unit tests PASS) and `backend/tests/live-location.e2e.js` (live Supabase E2E PASS); verified live browser QA across `location.html`, `nearby-services.html`, `emergency-services.html`, `simhastha.html`, and `new-complaint.html`.

## [v0.8.0] - 2026-12-10
### Added & Integrated (Task 08 — Smart City Services Platform)
- Applied additive migration `backend/src/database/migrations/0005_smart_city_services.sql` creating 10 normalized tables (`nashik_service_categories`, `nashik_bus_routes`, `nashik_bus_stops`, `nashik_bus_route_stops`, `nashik_bus_schedules`, `nashik_hotels`, `nashik_parking_locations`, `nashik_ev_charging_stations`, `nashik_emergency_services`, `nashik_simhastha_info`) and seeding verified Indian national emergency helplines (`112`, `100`, `101`, `108`, `1077`, `1091`).
- Implemented `backend/src/services/*` and `/api/v1/services/*` (public read-only endpoints + `department_admin`/`super_admin` `/manage/:module` CRUD).
- Connected `frontend/services.html` and created `bus-services.html`, `bus-route-details.html`, `hotels.html`, `hotel-details.html`, `parking.html`, `ev-charging.html`, `emergency-services.html`, and `simhastha.html` powered by `frontend/assets/js/smart-services.js`, plus Admin service creation in `admin.js`.
- Added `backend/tests/services.test.js` (31/31 unit tests PASS) and `backend/tests/live-services.e2e.js` (live Supabase E2E PASS); verified live browser QA across all 7 service pages on desktop (`1440x900`) and mobile (`390x844`) (PASS).

## [v0.7.0] - 2026-12-10
### Added & Integrated (Task 07 — Notification & Communication System)
- Applied additive migration `backend/src/database/migrations/0004_notifications.sql` extending `nashik_notifications` (`event_key`, `complaint_id`, `metadata`, `dedupe_key`, `read_at` + indexes) and creating `nashik_notification_preferences`.
- Implemented `backend/src/notifications/*` and `/api/v1/notifications` (`GET /`, `GET /unread-count`, `PATCH /:id/read`, `PATCH /read-all`, `DELETE /:id`, `GET /preferences`, `PATCH /preferences`) with strict ownership checks (`403` cross-user denial) and optional `EmailProvider` abstraction (disabled by default).
- Integrated non-blocking notification dispatch into `ComplaintService` (`createComplaint`, `assignComplaint`, `updateComplaintStatus`) and `ComplaintAIService` (`Critical`/`High` alerts and `super_admin` fallback alerts).
- Connected `frontend/notifications.html`, `frontend/assets/js/notifications.js`, `app.js` (`#nav-notif-count` live unread badge), and `dashboard.html` (`Recent Notifications`).
- Added `backend/tests/notifications.test.js` (27/27 unit tests PASS) and `backend/tests/live-notifications.e2e.js` (live Supabase E2E PASS); verified live browser QA across `dashboard.html` and `notifications.html` (PASS).

## [v0.6.0] - 2026-12-10
### Added & Integrated (Task 06 — Gemini AI Intelligence Integration)
- Implemented isolated Gemini AI backend module (`backend/src/ai/*` and `/api/v1/ai`): `GeminiProvider.js` (wrapping `@google/generative-ai` with `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, safe error mapping), `complaint-classification.js`, `ComplaintAIValidator.js`, `ComplaintAIRepository.js`, `ComplaintAIService.js` (with deterministic fallback), and `ComplaintAIController.js`.
- Applied additive migration `backend/src/database/migrations/0003_ai_analysis.sql` to live Supabase `nashik_complaint_ai_analysis` for reasoning, recommended department FK, human review status/corrections, model tracking, and indexes.
- Integrated non-blocking AI triage into `ComplaintService.createComplaint` so submissions never fail or hang when Gemini is unavailable.
- Connected `frontend/assets/js/api.js`, `complaints.js`, `department.js`, and `admin.js` to `/api/v1/ai/*` (advisory preview, citizen-safe detail view, staff Accept/Correct review, and Admin AI analytics + service status).
- Added `backend/tests/ai.test.js` (all 19/19 backend tests passing) and `backend/tests/live-ai.e2e.js` (live Supabase persistence + human review PASS).
- Added cache-busting `?v=20261210` on `api.js` and `complaints.js` in `frontend/new-complaint.html` and `frontend/complaint-details.html` and completed live authenticated browser QA across `new-complaint.html`, `complaint-details.html`, `department-dashboard.html`, and `admin.html` (all PASS; `GEMINI_API_KEY` configured and reached Gemini API which returned `429 AI_RATE_LIMITED`, triggering verified `Fallback Triage` persistence).

## [v0.5.0] - 2026-12-10
### Added & Connected (Task 05 — Department & Admin Backend Implementation)
- Implemented **Department Backend Module** (`backend/src/departments/*` and `/api/v1/departments`): `GET /me`, `GET /`, `GET /:id`, `GET /:id/members`, `GET /:id/stats`, `GET /:id/performance`, `GET /:id/complaints`, `POST /:id/complaints/:complaintId/notes` (STAFF internal notes), and `GET /:id/complaints/:complaintId/assignments` with strict RBAC and cross-department `403` isolation.
- Implemented **Admin Backend Module** (`backend/src/admin/*` and `/api/v1/admin`) strictly protected by `super_admin`: `GET /overview`, `GET /users`, `GET /users/:id`, `PATCH /users/:id/role`, `GET /departments`, `POST /departments`, `PATCH /departments/:id`, `GET /complaints`, and `GET /activity` (safe projections; never exposes `nashik_user_credentials`).
- Updated `frontend/assets/js/config.js`, `app.js`, `api.js`, `department.js`, and `admin.js` to connect `department-dashboard.html` and `admin.html` to `/api/v1/departments` and `/api/v1/admin` in Live API mode while keeping `DemoStore` strictly behind `nashik_demo_mode === '1'`.
- Added unit/API integration tests (`backend/tests/departments-admin.test.js`, 8/8 tests passing) and live Supabase E2E verification (`backend/tests/live-dept-admin.e2e.js`, PASS).
- Completed live authenticated browser QA (`http://127.0.0.1:3000` + `http://localhost:5001/api/v1` + Supabase) for `citizen` (`401`/`403` guards), `department_operator` (`department-dashboard.html` queue, filters, KPIs, live status update, desktop/mobile overflow), and `super_admin` (`admin.html` Overview, Complaints, Departments, Users, Activity) with `0` app JS errors and `0` failed app requests (`admin.html` layout overflow check was `BLOCKED` by `evaluate_script` timeout).

## [v0.4.0] - 2026-12-10
### Verified & Added (Task 04 — Live Supabase Migration & Persistence)
- Created idempotent `backend/src/database/migrations/0001_initial_schema.sql` mirroring `schema/index.js` and updated `backend/src/database/migrate.js` with `schema_migrations` tracking.
- Executed `npm run migrate` against live Mumbai (`ap-south-1`) Supabase PostgreSQL (`0001_initial_schema.sql` and `0002_complaint_management.sql` applied).
- Verified all 13 public tables (`nashik_users`, `nashik_user_credentials`, `nashik_departments`, `nashik_department_members`, `nashik_complaints`, `nashik_complaint_updates`, `nashik_complaint_assignments`, etc.), foreign keys, and indexes in PostgreSQL.
- Created and passed `backend/tests/live-supabase.e2e.js` proving real Supabase persistence across user registration/login, complaint creation, status transitions (`pending -> in_progress -> resolved` + `resolved_at`), 3-event timeline persistence, server restart retrieval, and `403` RBAC isolation.

## [v0.3.5] - 2026-12-10
### Fixed & Organized (Local Image Asset Management)
- Organized `frontend/assets/images/` into `hero/`, `destinations/`, `services/`, and `icons/` with verified WebP/PNG assets.
- Fixed stale `localStorage` destination-path caching in `frontend/assets/js/mock-store.js` (`getDestinations()` now always returns `SEED.destinations`).
- Added `fetchpriority="high"` on `hero/godavari-ramkund-hero.webp`, `loading="lazy"` on below-the-fold cards, and `frontend/vercel.json` `Cache-Control: public, max-age=31536000, immutable` headers for `/assets/images/*`.

## [v0.3.4] - 2026-12-10
### Fixed (Broken Destination Images & Sticky Navbar Positioning)
- Replaced placeholder SVGs for the hero and 4 destination cards with optimized local `.webp` photorealistic Nashik assets (`hero-nashik-godavari.webp`, `dest-panchavati.webp`, `dest-trimbakeshwar.webp`, `dest-vineyards.webp`, `dest-pandavleni.webp`).
- Fixed `.civic-header` in `frontend/assets/css/style.css` (`background: #142D4E; position: sticky; top: 0; z-index: 1050;`) and `html, body { overflow-x: clip; }` so sticky positioning never breaks and the hero starts cleanly below the navbar.
- Updated desktop & mobile navbar links in `frontend/index.html` (`Explore Nashik`, `City Services`, `Simhastha 2027`, `About`).

## [v0.3.3] - 2026-12-10
### Added & Redesigned (Visual Upgrade & Admin Control Centre)
- Generated 11 bespoke local SVG visual assets in `frontend/assets/images/` (Nashik Godavari hero, 4 destination trails, 6 Smart City service cards) — zero unverified external image URLs.
- Applied approved design tokens (`#142D4E` primary, `#087E83` secondary, `#D99B36` accent, `#F6F3ED` background, `#FFFFFF` surface, `#263238` text) and `Plus Jakarta Sans` + `Inter` typography in `variables.css`, `typography.css`, and `style.css`.
- Upgraded `frontend/index.html` & `public-home.js` with photographic hero, sticky scroll-transition navbar + language selector, 4 destination cards with zoom-on-hover, 6 photographic Smart City service cards, and clickable `tel:` emergency strip.
- Redesigned `frontend/admin.html` & `frontend/assets/js/admin.js` into a 9-module Smart City Administration Control Centre (Overview, Complaints, Departments, Users, Ward Management, Analytics, Emergency Reports, System Activity, Settings).

## [v0.3.2] - 2026-12-10
### Added (Premium Hybrid Tourism-Civic Frontend Upgrade)
- Enhanced `frontend/assets/css/style.css` with tourism-inspired destination cards (`.dest-card`), editorial search bar (`.hero-search-bar`), Simhastha 2027 readiness spotlight (`.simhastha-band`), and quick-discovery pills (`.pill-link`).
- Added curated Nashik destinations data (`Panchavati & Ramkund Ghats`, `Trimbakeshwar & Anjaneri`, `Nashik Vineyard & Gangapur Valley`, `Pandavleni Caves`) to `frontend/assets/js/mock-store.js` and `frontend/assets/js/public-home.js`.
- Upgraded `frontend/index.html` with discovery search, destination experience cards, visitor/transit modals, Simhastha 2027 spotlight, and Smart City portal links, and added `Destinations` filtering + `?q=` query prefill to `frontend/services.html` and `frontend/assets/js/services.js`.

## [v0.3.1] - 2026-12-10
### Added & Fixed (Task 03.1 — Supabase & JWT Integration Preparation)
- Generated local `JWT_SECRET` and `JWT_REFRESH_SECRET` in `backend/.env` (excluded from Git via `.gitignore`).
- Updated `backend/src/config/env.js`, `backend/src/database/connection.js`, `backend/src/server.js`, and `backend/.env.example` to support `DATABASE_URL` (with `prepare: false` for Supabase Transaction Pooler port `6543`) alongside PostgreSQL `SUPABASE_URL`.
- Fixed `backend/src/app.js` CORS for `credentials: true` in development and aligned `frontend/assets/js/config.js` local port to `5001`.
- Added `backend/src/database/migrate.js` (`npm run migrate`) and `backend/tests/auth-and-health.test.js` (`npm test`).

## [v0.3.0] - 2026-12-06
### Added (Task 03 — Real Complaint Management Backend)
- Extended `backend/src/database/schema/index.js` (`nashik_complaints`: `department_id`, `severity`, `priority`, `resolved_at`; `nashik_complaint_updates`: `previous_status` + indexes) and added non-destructive SQL migration `backend/src/database/migrations/0002_complaint_management.sql`.
- Implemented `ComplaintRepository.js`, `ComplaintValidator.js`, `ComplaintService.js` (RBAC + status transition state machine), `ComplaintController.js`, and mounted `/api/v1/complaints` in `backend/src/routes/v1/index.js`.
- Connected `frontend/assets/js/api.js`, `complaints.js`, `dashboard.js`, `department.js`, and `admin.js` to `/api/v1/complaints` as default Live API Mode, keeping `DemoStore` strictly as explicit demo-mode fallback.
- Added `backend/tests/complaints.test.js` covering RBAC, lifecycle transitions, status history timeline, pagination, filtering, and stats.

## [v0.2.1] - 2026-12-06
### Fixed (Task 02 — Frontend QA & Stabilization)
- Fixed `/api/v1/auth/register` payload mismatch in `frontend/assets/js/auth.js`: now sends `{ name, email, password }` matching `AuthController.js` (`AuthValidator.validateRegister`).
- Added protected-page session & role guards (`enforcePageGuard`) in `frontend/assets/js/app.js` with safe `?redirect=` and `?expired=1` handling in `auth.js`, plus background `/api/v1/auth/me` verification when an access token is present.
- Updated `api.clearSession()` in `frontend/assets/js/api.js` to clear `nashik_demo_mode` on sign-out.
- Added duplicate-submission lock on `new-complaint-form` (`complaints.js`) and `escapeHtml` helper in `app.js`.
- Added mobile navigation toggle (`#public-mobile-toggle` / `#public-mobile-menu`) to `frontend/index.html` and `app.js`.
- Verified HTTP `200 OK` across all 14 HTML pages and 15 CSS/JS/component assets on `http://127.0.0.1:3000` and `node --check` across all 12 JS modules.

## [v0.2.0] - 2026-12-05
### Added
- Completed Frontend Task 01 (Complete Vanilla HTML/CSS/JS Frontend Implementation):
  - Created unified `frontend/assets/css/style.css` and updated `variables.css` with dark-navy civic foundation, cyan/blue accents, and light dashboard surfaces.
  - Created `frontend/assets/js/config.js` (environment-aware `/api/v1` base URL and role routing) and `frontend/assets/js/mock-store.js` (isolated demonstration data store for unimplemented domain APIs).
  - Updated `api.js` for `/api/v1/auth/*` and `/api/v1/health*` with `credentials: 'include'` and automatic refresh retry.
  - Upgraded `app.js`, `navbar.html`, `sidebar.html`, and `footer.html` with session-aware user display, role-aware sidebar navigation, modals, confirmation dialogs, and toasts.
  - Implemented `index.html` (civic landing page), `services.html` (Smart City Services & Simhastha 2027 directory), `forgot-password.html`, `dashboard.html`, `complaints.html`, `new-complaint.html` (with AI Triage preview), `complaint-details.html`, `department-dashboard.html`, `admin.html`, `profile.html`, `notifications.html`, and `settings.html`.

## [v0.1.6] - 2026-07-29
### Added
- Completed Backend Phase 1.0 (Infrastructure Foundation).
- Initialized Express.js server with comprehensive security middlewares (Helmet, xss-clean, hpp, rate-limiter, cors).
- Created base backend directory architecture (`src/controllers`, `src/services`, `src/repositories`, etc.).
- Created `/api/health` endpoint for infrastructure monitoring.
- Created `docs/BACKEND_ARCHITECTURE.md` and `docs/BACKEND_REPORT.md`.

## [v0.1.5] - 2026-07-29
### Fixed
- Replaced absolute paths (`/assets/`) with relative paths (`assets/`) in all HTML files.
- Fixed `app.js` Component Loader to fetch components using relative paths.
- Updated all navigation links to use relative page URLs instead of root-absolute URLs.
- Restored Live Server compatibility, eliminating "Cannot GET" errors.

## [v0.1.4] - 2026-07-26
### Added
- Project root standardization (`.gitignore`, `README.md`, `LICENSE`, `PROJECT_STRUCTURE.md`, `PROJECT_HEALTH_REPORT.md`).
- Established base Git repository.

### Removed
- Permanently deleted the legacy `nashik-one/` Next.js frontend directory to solidify the Vanilla JS architectural mandate.
- Purged all `.DS_Store` and `*.log` cache files.

## [v0.1.3] - 2026-07-26
### Added
- Completed Phase 0.3 (Design System Implementation).
- Implemented robust CSS for Alerts.
- Generated `components.html` acting as the living style guide and showcase for Typography, Colors, Buttons, Badges, Tables, Forms, Skeletons, and Animations.

## [v0.1.2] - 2026-07-26
### Added
- Completed Phase 0.2 (Reusable Components).
- Created `skeleton-loader.html` and `theme-switch.html` components.
- Enhanced `app.js` dynamic loader to recursively resolve nested `[data-component]` tags.

## [v0.1.1] - 2026-07-26
### Added
- Completed Phase 0.1 (Frontend Project Foundation).
- Created `frontend/README.md` documenting the vanilla JS architecture.
- Added `utils.js` for global helpers (formatting, debouncing, toasts).
- Added `theme.js` for light/dark mode state management via `localStorage`.

## [v0.1.0] - 2026-07-26
### Added
- Created complete documentation suite (`prd.md`, `architecture.md`, `design.md`, `phases.md`, `rules.md`, `memory.md`, `changelog.md`).
- Initialized Express.js backend architecture.
- Ported database schemas, Drizzle ORM connections, and repository patterns.
- Created robust REST API layer (`/api/auth`, `/api/complaints`, `/api/dashboard`).
- Integrated Google Gemini AI (`gemini-1.5-flash`) for multi-modal complaint categorization.
- Built complete pure HTML5/CSS3/Vanilla JS frontend UI.
- Developed custom CSS Design System.
- Created Vanilla JS dynamic component injector.
- Built unified `ApiClient` for secure JWT handling and auto-refresh.

## [v0.1.7] - 2026-07-29
### Added
- Completed Backend Phase 2.0 — Database Foundation.
- `DatabaseManager` singleton (`connection.js`) with connect, healthCheck, transaction, and disconnect.
- Drizzle ORM schema in JavaScript (`database/schema/index.js`) — mirrors all TypeScript schemas.
- `BaseRepository` class with `findById`, `findAll`, `create`, `update`, `delete`, `exists`, `paginate`.
- `GET /api/health/database` endpoint — returns connection status and latency.
- Graceful `SIGTERM`/`SIGINT` shutdown in `server.js`.
- `docs/DATABASE_ARCHITECTURE.md` and `docs/DATABASE_REPORT.md`.

## [v0.1.8] - 2026-07-29
### Added
- Completed Backend Phase 2.5 — Core Utilities & Infrastructure.
- `constants/` layer: httpStatus, roles, complaintStatus, departments, messages.
- `utils/` layer: ApiResponse, asyncHandler, logger (colour/plain), pagination, Validator.
- `errors/` layer: AppError base + 6 typed subclasses (Validation, Authentication, Authorization, NotFound, Conflict, Database).
- `middleware/errorHandler.js` — global error formatter with dev/prod stack trace toggle.
- `middleware/notFound.js` — standardised 404 catch-all.
- `routes/v1/index.js` — API versioned to `/api/v1/`.
- Rewrote `app.js` to use all new infrastructure.
- `docs/CORE_UTILITIES_ARCHITECTURE.md` and `docs/CORE_UTILITIES_REPORT.md`.

## [v0.1.9] - 2026-07-29
### Added
- Completed Backend Phase 3.0 — Authentication & Authorization.
- JWT access token (15m) + HttpOnly refresh token cookie (7d) pair.
- Refresh token rotation with bcrypt hash storage and reuse detection.
- RBAC middleware: authenticate(), authorize(), verifyRefreshToken().
- Endpoints: POST /register, /login, /logout, /refresh, GET /me.
- nashik_user_credentials table in JS schema.
- Auth-specific rate limiter (20 req / 15 min) on register and login.
- Timing-attack mitigation: bcrypt.compare() always runs regardless of email existence.
- docs/AUTHENTICATION_ARCHITECTURE.md and docs/AUTHENTICATION_REPORT.md.
