# Nashik One - Development Phases

## Phase 0.1: Project Foundation (Frontend Setup)
- **Objectives**: Initialize empty frontend architecture to guarantee structural integrity.
- **Deliverables**: Empty CSS/JS files and frontend README.
- **Checklist**:
  - [x] Create standard directories (`assets/css`, `js`, `components`, etc.)
  - [x] Create core CSS files (`variables.css`, `layout.css`, etc.)
  - [x] Create core JS files (`app.js`, `api.js`, `utils.js`, `theme.js`)
  - [x] Generate `frontend/README.md`
- **Exit Criteria**: Directory matches strict architectural guidelines.
- **Dependencies**: None.
- **Estimated Complexity**: Low

## Phase 0: Design System & Architecture
- **Objectives**: Establish foundational CSS architecture and core JS injection utilities.
- **Deliverables**: `variables.css`, `reset.css`, `layout.css`, `components.css`, `app.js` component loader.
- **Checklist**:
  - [x] Create CSS variable tokens.
  - [x] Define Light/Dark mode.
  - [x] Create global layout wrappers.
- **Exit Criteria**: A blank HTML page can successfully load the design system and toggle themes.
- **Dependencies**: None.
- **Estimated Complexity**: Low

## Phase 0.2: Reusable Components
- **Objectives**: Build strict pure HTML/CSS components for component injection.
- **Deliverables**: Navbar, Sidebar, Footer, Loader, Modal, Toast, Breadcrumb, Pagination, Empty State, Skeleton Loader, Theme Switch.
- **Checklist**:
  - [x] Create core HTML component fragments without duplication.
  - [x] Implement robust dynamic component injection via `app.js`.
  - [x] Add pure CSS styling in `components.css`.
- **Exit Criteria**: All reusable components exist in `components/` and are fully responsive/accessible.
- **Dependencies**: Phase 0.1
- **Estimated Complexity**: Medium

## Phase 0.3: Design System Implementation
- **Objectives**: Solidify the complete CSS design system and visual language.
- **Deliverables**: Comprehensive CSS coverage and `components.html` showcase page.
- **Checklist**:
  - [x] Verify styles for Buttons, Inputs, Cards, Tables, Forms, Badges, Alerts.
  - [x] Consolidate Typography, Spacing, Grids, Shadows.
  - [x] Verify Animations, Light/Dark Modes.
  - [x] Generate `components.html` to visually demonstrate all UI elements.
- **Exit Criteria**: `components.html` displays all fragments beautifully in both light and dark mode.
- **Dependencies**: Phase 0.2
- **Estimated Complexity**: Low

## Phase 0.4: Project Cleanup & Repository Preparation
- **Objectives**: Purge legacy Next.js files and establish a pristine GitHub-ready repository.
- **Deliverables**: `.gitignore`, `README.md`, `LICENSE`, `PROJECT_STRUCTURE.md`, `PROJECT_HEALTH_REPORT.md`.
- **Checklist**:
  - [x] Delete `nashik-one/` and all caching/log files.
  - [x] Ensure decoupled structure (`frontend/`, `backend/`, `docs/`) is perfect.
  - [x] Generate required root repository documentation.
- **Exit Criteria**: `git status` shows a clean tree with all legacy files removed.
- **Dependencies**: Phase 0.3
- **Estimated Complexity**: Medium

## Phase 1: Reusable UI Components
- **Objectives**: Build the static HTML fragments used across the app.
- **Deliverables**: `navbar.html`, `sidebar.html`, `footer.html`, `modal.html`, `toast.html`, `loader.html`.
- **Checklist**:
  - [x] Code UI fragments.
  - [x] Test dynamic injection via `app.js`.
- **Exit Criteria**: Components load seamlessly on a test page without duplicating HTML.
- **Dependencies**: Phase 0.
- **Estimated Complexity**: Low

## Phase 2: Core Backend Integration (REST API Layer)
- **Objectives**: Bridge the gap between the pure HTML frontend and the Node.js backend.
- **Deliverables**: Express backend initialization, `api.js` frontend wrapper.
- **Checklist**:
  - [x] Convert Next.js logic to Express routes.
  - [x] Build robust `api.js` with JWT interceptors.
  - [x] Implement Auto-Refresh token logic.
- **Exit Criteria**: Frontend can successfully make authenticated calls to the backend.
- **Dependencies**: Database schema established.
- **Estimated Complexity**: High

## Phase 3: Auth & Landing Pages
- **Objectives**: Implement user onboarding flows.
- **Deliverables**: `index.html`, `login.html`, `register.html`, `auth.js`.
- **Checklist**:
  - [x] Build UI forms.
  - [x] Wire up to `ApiClient.login()` / `register()`.
- **Exit Criteria**: Users can register and log in to receive real JWTs.
- **Dependencies**: Phase 1, Phase 2.
- **Estimated Complexity**: Medium

## Phase 4: Citizen Portal (Complaints)
- **Objectives**: Allow citizens to report issues and track statuses.
- **Deliverables**: `dashboard.html`, `complaints.html`, `new-complaint.html`, `complaint-details.html`, `complaints.js`.
- **Checklist**:
  - [x] Build Dashboard UI and wire Chart.js.
  - [x] Build paginated complaints list.
  - [x] Build detailed timeline view.
  - [x] Build new complaint submission form.
- **Exit Criteria**: Citizen can complete end-to-end complaint submission and view it on their dashboard.
- **Dependencies**: Phase 3.
- **Estimated Complexity**: High

## Phase 5: Staff/Admin Portals
- **Objectives**: Build interfaces for department operators and super admins.
- **Deliverables**: `department-dashboard.html`, `admin.html`.
- **Checklist**:
  - [x] Skeleton UI for operator triage.
  - [x] Admin system configurations.
- **Exit Criteria**: Role-based routing directs staff to appropriate dashboards.
- **Dependencies**: Phase 4.
- **Estimated Complexity**: Medium

## Phase 6: AI Integration (Gemini)
- **Objectives**: Automate complaint categorization and assignment.
- **Deliverables**: `ai.service.ts` integration with `@google/generative-ai`.
- **Checklist**:
  - [x] Configure multimodal prompt.
  - [x] Enforce structured JSON output.
  - [x] Hook into complaint creation flow.
- **Exit Criteria**: New complaints are instantly analyzed and categorized by AI on the backend.
- **Dependencies**: Phase 2, Phase 4.
- **Estimated Complexity**: High

## Phase 7: Media & Maps
- **Objectives**: Support image uploads and GPS selection.
- **Deliverables**: Cloudinary backend integration, Google Maps UI picker.
- **Checklist**:
  - [ ] Implement file upload API endpoint.
  - [ ] Add map widget to `new-complaint.html`.
- **Exit Criteria**: Complaints include real image URLs and exact lat/lng coordinates.
- **Dependencies**: Phase 4.
- **Estimated Complexity**: Medium

## Phase 8: Notifications
- **Objectives**: Real-time or polled alerts for users.
- **Deliverables**: `notifications.html`, Backend events service.
- **Checklist**:
  - [ ] Real DB table for notifications.
  - [ ] Frontend toast triggers on new events.
- **Exit Criteria**: Citizens get alerted when complaint status changes.
- **Dependencies**: Phase 2.
- **Estimated Complexity**: Low

## Phase 9: Analytics
- **Objectives**: Advanced reporting for admins.
- **Deliverables**: Admin charting interfaces.
- **Checklist**:
  - [ ] DB Aggregation queries.
  - [ ] Chart.js complex configurations.
- **Exit Criteria**: Admin can view city-wide complaint hotspots.
- **Dependencies**: Phase 5.
- **Estimated Complexity**: Medium

## Phase 10: Testing
- **Objectives**: Ensure system stability.
- **Deliverables**: Unit tests, E2E flows.
- **Checklist**:
  - [ ] Backend API tests (Jest/Supertest).
  - [ ] Frontend manual QA.
- **Exit Criteria**: 80% test coverage on critical paths.
- **Dependencies**: All features complete.
- **Estimated Complexity**: High

## Phase 11: Deployment
- **Objectives**: Go live.
- **Deliverables**: Production URLs.
- **Checklist**:
  - [ ] Deploy Backend to production server.
  - [ ] Deploy Frontend to static host.
  - [ ] Update CORS and ENV vars.
- **Exit Criteria**: Platform is publicly accessible and fully functional.
- **Dependencies**: Phase 10.
- **Estimated Complexity**: Medium

## Phase 0.5: Bug Fix Sprint – Frontend Foundation Repair
- **Objectives**: Ensure all pages render correctly with Live Server without CSS or navigation path issues.
- **Deliverables**: `FRONTEND_FIX_REPORT.md`
- **Checklist**:
  - [x] Enforce relative paths for CSS (`assets/css/...`).
  - [x] Enforce relative paths for JS (`assets/js/...`).
  - [x] Enforce relative paths for Component fetching.
  - [x] Fix all navigation links to be relative.
- **Exit Criteria**: Running `Live Server` from VS Code returns zero "Cannot GET" errors and assets load flawlessly.
- **Dependencies**: Phase 0.4
- **Estimated Complexity**: Low

## Phase 1.0: Backend Infrastructure Foundation
- **Objectives**: Initialize base Node.js/Express.js backend with security, parsers, logging, and environment validation.
- **Deliverables**: `app.js`, `server.js`, `env.js`, `.env.example`, `BACKEND_ARCHITECTURE.md`, `BACKEND_REPORT.md`.
- **Checklist**:
  - [x] Create strict layered folder structure in `/src`.
  - [x] Install and configure security middleware (Helmet, CORS, Rate Limit, XSS-Clean).
  - [x] Configure body parsers, compression, and Morgan logger.
  - [x] Setup global error handling and 404 handler.
  - [x] Implement `/api/health` route.
- **Exit Criteria**: `npm start` runs successfully and `/api/health` returns `{"status":"OK"}`.
- **Dependencies**: Phase 0.5
- **Estimated Complexity**: Medium

## Phase 2.0: Database Foundation
- **Objectives**: Establish the Drizzle ORM + Supabase connection layer, schema registry, and BaseRepository.
- **Deliverables**: `connection.js`, `schema/index.js`, `BaseRepository.js`, `DATABASE_ARCHITECTURE.md`, `DATABASE_REPORT.md`.
- **Checklist**:
  - [x] `DatabaseManager` singleton with connect, health, transaction, disconnect.
  - [x] Full Drizzle schema in JavaScript (all 11 tables, 9 enums).
  - [x] `BaseRepository` with findById, findAll, create, update, delete, exists, paginate.
  - [x] `GET /api/health/database` endpoint.
  - [x] Graceful shutdown on SIGTERM / SIGINT.
- **Exit Criteria**: Server starts, `/api/health` returns 200, `/api/health/database` responds correctly (disconnected without credentials, connected with real credentials).
- **Dependencies**: Phase 1.0
- **Estimated Complexity**: Medium

## Phase 2.5: Core Utilities & Infrastructure
- **Objectives**: Build the shared backend foundation every future module depends on.
- **Deliverables**: constants/, utils/, errors/, middleware/, versioned routes/v1/.
- **Checklist**:
  - [x] 5 constant files (httpStatus, roles, complaintStatus, departments, messages).
  - [x] ApiResponse factory with success/created/updated/deleted/paginated/error.
  - [x] asyncHandler — eliminates try/catch in all future route handlers.
  - [x] Structured logger with colour dev / plain-text prod output.
  - [x] Fluent Validator class with throwIfInvalid().
  - [x] AppError base + 6 typed error subclasses.
  - [x] Global errorHandler middleware (hides stacks in production).
  - [x] notFound catch-all middleware.
  - [x] API versioning — all routes under /api/v1/.
- **Exit Criteria**: Server starts, /api/v1/health returns 200, /api/v1/health/database responds, 404 returns ApiResponse format.
- **Dependencies**: Phase 2.0
- **Estimated Complexity**: Medium

## Phase 3.0: Authentication & Authorization
- **Objectives**: Build production-ready JWT auth with RBAC, refresh token rotation, and HttpOnly cookies.
- **Deliverables**: AuthRepository, AuthService, AuthController, AuthMiddleware, AuthValidator, auth routes, credentials schema.
- **Checklist**:
  - [x] Register endpoint with validation and ConflictError on duplicate email.
  - [x] Login with constant-time bcrypt comparison (timing-attack mitigation).
  - [x] Access token (Bearer, 15m) + Refresh token (HttpOnly cookie, 7d).
  - [x] Refresh token rotation — old token invalidated on each use.
  - [x] Reuse detection — mismatched hash invalidates session.
  - [x] Logout invalidates refresh token server-side.
  - [x] authenticate() middleware validates Bearer token.
  - [x] authorize(...roles) middleware enforces RBAC.
  - [x] verifyRefreshToken() reads HttpOnly cookie.
  - [x] Auth-specific stricter rate limiter.
- **Exit Criteria**: All 7 test cases pass. Server starts. Validation, auth errors, and 404 all use ApiResponse format.
- **Dependencies**: Phase 2.5
- **Estimated Complexity**: High


---

## Frontend Task 01: Complete Frontend Implementation (2026-12-05)
- [x] Unified CSS architecture (`assets/css/style.css` + `variables.css`)
- [x] Environment-aware `/api/v1` client (`config.js`, `api.js`) & separated `mock-store.js`
- [x] Public Smart City landing page (`index.html`) & Services directory (`services.html`)
- [x] Auth flows (`login.html`, `register.html`, `forgot-password.html`) with role-aware redirects
- [x] Citizen, Department, and Super-Admin portals + AI Triage UI


---

## Task 03: Real Complaint Management Backend (2026-12-06)
- [x] Non-destructive Drizzle schema & SQL migration (`0002_complaint_management.sql`)
- [x] Repository, Validator, Service (RBAC + state machine), Controller, and `/api/v1/complaints` routes
- [x] Frontend `api.js`, `complaints.js`, `dashboard.js`, `department.js`, `admin.js` wired to Live API Mode
- [x] Automated Express API & RBAC test suite (`tests/complaints.test.js`) passing
- [ ] Live Supabase PostgreSQL persistence test (blocked: `SUPABASE_URL`/`SUPABASE_KEY` unset in `backend/.env`)


---

## Visual Upgrade & Image/Navbar Stabilization (2026-12-10)
- [x] Optimized local `.webp` photography for Nashik hero & 4 destination cards
- [x] Dedicated local `.svg` visuals for 6 Smart City service cards
- [x] Sticky `#142D4E` navbar + `overflow-x: clip` + hero positioning below navbar
- [x] 9-module Admin Control Centre (`admin.html`, `admin.js`)


---

## Task 04: Supabase Database Migration & Live Persistence (2026-12-10)
- [x] Idempotent `0001_initial_schema.sql` & `schema_migrations` tracking in `migrate.js`
- [x] `npm run migrate` executed cleanly against Mumbai (`ap-south-1`) Supabase PostgreSQL
- [x] Live tables, columns, FKs, and indexes verified
- [x] `tests/live-supabase.e2e.js` passed end-to-end against live Supabase

## Task 05: Department & Admin Backend Implementation (Completed 2026-12-10)
- [x] Department Module (`/api/v1/departments`: memberships, members, stats, performance, queue, internal notes, assignment history)
- [x] Admin Module (`/api/v1/admin`: overview, users, role updates, departments CRUD, complaints oversight, activity feed)
- [x] Frontend `department-dashboard.html` & `admin.html` wired to live APIs with `DemoStore` isolated behind `nashik_demo_mode === '1'`
- [x] Unit & Live Supabase E2E verification passing

## Task 06: Gemini AI Intelligence Integration (Completed 2026-12-10)
- [x] `backend/.env.example` & `env.js` updated (`GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`) using existing `@google/generative-ai`
- [x] Additive migration `0003_ai_analysis.sql` applied to live Supabase (`nashik_complaint_ai_analysis`)
- [x] AI Provider, Validator, Repository, Service, Controller, and `/api/v1/ai` routes implemented with rate limiting & RBAC
- [x] Non-blocking AI triage integrated into `ComplaintService.createComplaint`
- [x] Frontend `new-complaint.html`, `complaint-details.html`, `department-dashboard.html`, and `admin.html` connected
- [x] Unit tests (19/19 PASS), Live Supabase AI E2E (PASS), & Task 06 Live Browser QA (PASS across all 4 pages; Gemini API returned 429 `AI_RATE_LIMITED`, verified fallback persistence)

## Task 07: Notification & Communication System (Completed 2026-12-10)
- [x] Additive migration `0004_notifications.sql` applied (`nashik_notifications` extensions + `nashik_notification_preferences`)
- [x] Notification backend module (`NotificationRepository`, `NotificationValidator`, `NotificationService`, `NotificationController`, `EmailProvider`, `/api/v1/notifications`)
- [x] Complaint & AI lifecycle triggers integrated (non-blocking, deduplicated, critical-alert safety override)
- [x] Frontend `notifications.html`, `notifications.js`, `app.js` navbar badge, and `dashboard.html` Recent Notifications connected
- [x] Unit tests (27/27 PASS), Live Supabase E2E (PASS), & Live Browser QA (PASS); Live email delivery BLOCKED (disabled by default)

## Task 08: Smart City Services Platform (Completed 2026-12-10)
- [x] Additive migration `0005_smart_city_services.sql` applied (10 tables + seeded categories & verified national emergency helplines)
- [x] Services backend module (`/api/v1/services/*` + `/manage/:module` RBAC)
- [x] Dedicated frontend pages (`bus-services.html`, `bus-route-details.html`, `hotels.html`, `hotel-details.html`, `parking.html`, `ev-charging.html`, `emergency-services.html`, `simhastha.html`) & updated `services.html` + `admin.html`
- [x] Unit tests (31/31 PASS), Live Supabase E2E (PASS), & Live Browser QA across all 7 service pages (PASS)

## Task 09: Location Intelligence & Google Maps Integration (Completed 2026-12-10)
- [x] `GET /api/v1/services/nearby` with Haversine distance & strict coordinate validation (`geo.js`, `ServiceValidator`, `SmartCityService`, `ServiceRepository`)
- [x] `ComplaintValidator` strict `lat`/`lng` bounds validation (`[-90,90]`, `[-180,180]`)
- [x] Reusable `location.js`, `maps.js` (graceful fallback), and `nearby-services.js`
- [x] `location.html`, `nearby-services.html`, and enhancements to `emergency-services.html`, `simhastha.html`, and `new-complaint.html`
- [x] Unit tests (36/36 PASS), Live Supabase E2E (PASS), & Browser QA (PASS on 4 pages x 4 viewports + `new-complaint.html` desktop)
