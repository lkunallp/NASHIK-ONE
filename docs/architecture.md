# Nashik One - System Architecture

## Overall Architecture
Nashik One utilizes a fully decoupled architecture:
- **Frontend**: A static, modular Single Page Application (SPA) built with pure HTML, CSS, and Vanilla JavaScript. Served independently.
- **Backend**: A RESTful Node.js/Express.js API server.
- **Database**: PostgreSQL hosted on Supabase, managed via Drizzle ORM.

```mermaid
graph TD
    Client[Browser (HTML/CSS/Vanilla JS)] -->|REST APIs (fetch)| API[Express.js API]
    API -->|SQL via Drizzle| DB[(PostgreSQL/Supabase)]
    API -->|REST| Gemini[Google Gemini AI]
    API -->|Uploads| Cloudinary[Cloudinary Storage]
```

## Folder Structure
```text
NASHIK-ONE/
├── docs/                # Project Documentation
├── frontend/            # Pure UI Layer
│   ├── assets/
│   │   ├── css/         # Modular CSS System
│   │   ├── js/          # Vanilla JS Logic & api.js
│   ├── components/      # Reusable HTML fragments
│   └── *.html           # Pages
└── backend/             # Express API Layer
    ├── src/
    │   ├── controllers/ # HTTP Request Handlers
    │   ├── database/    # Drizzle Schema & Connection
    │   ├── middlewares/ # Auth & Error Handling
    │   ├── repositories/# DB Access Layer
    │   ├── routes/      # Express Routers
    │   ├── services/    # Business Logic & AI
    │   ├── app.ts       # Express Setup
    │   └── server.ts    # Entry Point
```

## Frontend Architecture
- **Component Injection**: Reusable UI fragments (Navbar, Sidebar, Modals) are stored as raw `.html` files in `/components/` and injected dynamically into the DOM via `fetch()` in `app.js`.
- **API Wrapper**: All network calls pass through a centralized `ApiClient` in `api.js` which automatically attaches JWT Bearer tokens and handles token refresh loops transparently.

## Backend Architecture
- **Layered Pattern**: Routes -> Controllers -> Services -> Repositories -> Database.
- **Services**: Contain pure business logic (e.g., state machines for complaint status, AI prompt generation).
- **Repositories**: Exclusively handle Drizzle ORM queries to keep SQL separate from business rules.

## API Flow
1. Client calls `api.js` wrapper.
2. `api.js` attaches JWT and executes HTTP fetch.
3. Express Router matches endpoint and applies `auth.middleware.ts`.
4. Controller parses/validates request (Zod) and calls Service.
5. Service executes logic, calls Repository.
6. Repository queries Database.
7. Controller returns JSON response.

## Authentication Flow
- **Supabase Auth**: We leverage Supabase's GoTrue authentication.
- **Login**: Client sends credentials -> Express calls Supabase -> Returns JWT (`access_token`, `refresh_token`) -> Client stores in `localStorage`.
- **Session**: `api.js` sends `Bearer <access_token>`. Express validates it via Supabase. If expired, `api.js` automatically calls `/api/auth/refresh`, gets new tokens, and retries the original request.

## Complaint Flow
1. Citizen submits form (text + images).
2. Frontend calls `POST /api/complaints`.
3. Backend saves complaint as `pending`.
4. Backend triggers `ai.service.ts` to analyze data.
5. AI returns structured JSON.
6. Backend saves AI metadata and updates complaint timeline.
7. Event dispatched for notifications.

## AI Flow
```mermaid
sequenceDiagram
    participant S as ComplaintsService
    participant AI as AiService
    participant G as Gemini API
    
    S->>AI: analyzeComplaint(title, desc, images)
    AI->>G: generateContent (Multimodal Prompt)
    G-->>AI: Raw JSON Response
    AI-->>S: Parsed AiComplaintAnalysis Object
```

## Notification Flow
Event-driven architecture inside the Service layer. When a state changes (e.g., `COMPLAINT_RESOLVED`), `eventsService` triggers and creates notification records to be fetched by the user.

## Database Overview
- **Users**: Roles (citizen, staff, admin), profile details.
- **Complaints**: Core ticket data, coordinates, status enum.
- **Complaint Updates**: Timeline events, internal notes.
- **AI Analysis**: Gemini output metadata.

## Component Hierarchy (Frontend)
- `App Wrapper`
  - `Sidebar`
  - `Main Content`
    - `Navbar`
    - `Page Container`
      - `Page Specific Widgets (Charts, Tables)`
    - `Footer`
- `Modals`, `Toasts` (Global Overlays)

## Naming Conventions
- CSS: BEM-inspired utility classes (kebab-case).
- JS/TS Files: kebab-case (e.g., `auth.controller.ts`).
- JS Variables/Functions: camelCase.
- Classes/Models: PascalCase.
- DB Tables: snake_case.

## Coding Standards
- Strict TypeScript in Backend.
- ES6+ Modules in Frontend (avoiding global namespace pollution where possible).
- Prettier/ESLint for automated formatting.

## Error Handling Strategy
- **Frontend**: `api.js` throws unified Error objects. `app.js` catches them and triggers Global Toast Notifications.
- **Backend**: Controllers wrap logic in `try/catch`. Errors fall through to `error.middleware.ts` which centralizes logging and JSON response formatting (e.g., mapping Zod errors to 400 Bad Request).

## State Management Strategy (Vanilla JS)
- Global UI State (Theme, Sidebar status) managed in `app.js` using `localStorage` and DOM classes.
- Session State managed in `localStorage` (`access_token`, `user`).
- Transient Page Data loaded dynamically per page load via DOM manipulation. No complex reactive stores (Redux/Vuex) are used.

## Deployment Architecture
- Frontend: Hosted as static assets (Vercel, Netlify, or standard Nginx server).
- Backend: Deployed on a Node.js runtime (Render, Heroku, AWS EC2).
- Database: Managed Supabase instance.


---

## Frontend Module Architecture (Updated 2026-12-05)
- **Configuration & API (`assets/js/config.js`, `assets/js/api.js`):** Resolves `/api/v1` base URL, sends `Authorization: Bearer` + `credentials: 'include'`, and handles automatic `/auth/refresh` retries.
- **Separated Demonstration Store (`assets/js/mock-store.js`):** Isolates mock data and local interactive state for Complaints, AI Triage, Department Queue, Admin Oversight, and Smart City Services so it can be swapped 1:1 with `/api/v1` endpoints as backend modules are completed.
- **Role-Aware Shell (`assets/js/app.js`):** Injects `navbar.html`, `sidebar.html`, and `footer.html`, dynamically populates sidebar navigation for `citizen`, `department`, and `super_admin` roles, and provides shared `openModal`, `confirmDialog`, and `showToast` utilities.


---

## Complaint Management Backend Architecture (2026-12-06)
- **Routes (`backend/src/routes/v1/complaints.js`):** All routes require `authenticate` JWT middleware; `PATCH /:id/status` requires `department_operator | department_admin | super_admin`; `PATCH /:id/assign` requires `department_admin | super_admin`.
- **State Machine (`ComplaintService.js`):** Enforces valid transitions (`pending -> in_progress | rejected | closed`, `in_progress -> resolved | rejected | pending`, `resolved -> closed | in_progress`), sets `resolvedAt` on `resolved`, and atomically appends a `STATUS_CHANGE` row to `nashik_complaint_updates`.


---

## Live Supabase PostgreSQL Configuration (2026-12-10)
- **Driver & Pooling:** `postgres` (`postgres-js`) + Drizzle ORM connected via Supabase Transaction Pooler (`port 6543`, `prepare: false`, SSL enabled) configured via `DATABASE_URL` in `backend/.env` (Git-ignored).
- **Migrations:** Managed via `backend/src/database/migrate.js` (`npm run migrate`), tracking applied SQL files in `schema_migrations`.

## Department & Admin API Modules (`/api/v1/departments`, `/api/v1/admin`)
- **Department Module (`backend/src/departments/`)**: Enforces `department_operator`, `department_admin`, and `super_admin` access via `AuthMiddleware.authorize` and membership checks via `ComplaintRepository.getUserDepartmentIds`. Supports `INTERNAL_NOTE` (`visibility: 'STAFF'`) entries in `nashik_complaint_updates` and assignment history reads from `nashik_complaint_assignments`.
- **Admin Module (`backend/src/admin/`)**: Strictly gated by `authenticate` + `authorize(ROLES.SUPER_ADMIN)`. Queries `nashik_users` with safe projections only (excluding `nashik_user_credentials`), manages `nashik_departments`, aggregates `nashik_complaints` overview stats, and streams recent `nashik_complaint_updates` activity.

## Gemini AI Intelligence Module (`/api/v1/ai`)
- **Layered Architecture**: `routes/v1/ai.js` -> `ComplaintAIController` -> `ComplaintAIService` -> `GeminiProvider` (`@google/generative-ai`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`) -> `ComplaintAIValidator` -> `ComplaintAIRepository` -> `nashik_complaint_ai_analysis` (Supabase PostgreSQL).
- **Non-Blocking Submission**: `ComplaintService.createComplaint` saves the complaint first and triggers `ComplaintAIService.analyzeComplaintSafe` asynchronously so Gemini unavailability or rate limits never delay or fail citizen submissions.
- **Safety & Fallback**: Deterministic keyword fallback (`rule-based-v1`) activates when `GEMINI_API_KEY` is missing, times out, or fails; `Critical` complaints are flagged for immediate human review with direct emergency contact guidance (112/101/108) without claiming automated dispatch.
- **Human Oversight**: Department staff (`department_operator`, `department_admin`, `super_admin`) can accept or correct AI recommendations via `PATCH /api/v1/ai/complaints/:complaintId/review` while preserving original AI outputs. Citizen responses omit internal `reasoning` and `reviewNotes`.
- **Cache-Busting & Live QA**: `new-complaint.html` and `complaint-details.html` load `api.js?v=20261210` and `complaints.js?v=20261210` to avoid stale browser cache serving legacy demo triage handlers. Live browser QA verified end-to-end fallback persistence when Gemini returns `429` (`AI_RATE_LIMITED`).

## Notification & Communication System (`/api/v1/notifications`)
- **Layered Architecture**: `routes/v1/notifications.js` -> `NotificationController` -> `NotificationService` -> `NotificationRepository` -> `nashik_notifications` & `nashik_notification_preferences` (Supabase PostgreSQL).
- **Event Triggers**: Integrated non-blocking event dispatch into `ComplaintService` (`createComplaint`, `assignComplaint`, `updateComplaintStatus`) and `ComplaintAIService` (`notifyAISeverity` for `Critical`/`High`, `notifyAIFallbackAlert` for `super_admin` with hourly deduplication).
- **Safety & Preferences**: `ai_critical_alert` notifications are always delivered in-app regardless of `inAppEnabled` or `aiCriticalAlerts` preferences; optional `EmailProvider` is disabled by default (`EMAIL_ENABLED !== 'true'`).

## Smart City Services Platform (`/api/v1/services`)
- **Layered Architecture**: `routes/v1/services.js` -> `ServiceController` -> `SmartCityService` -> `ServiceRepository` -> Supabase PostgreSQL (`nashik_service_categories`, `nashik_bus_routes`, `nashik_bus_stops`, `nashik_bus_route_stops`, `nashik_bus_schedules`, `nashik_hotels`, `nashik_parking_locations`, `nashik_ev_charging_stations`, `nashik_emergency_services`, `nashik_simhastha_info`).
- **Data Integrity & Static vs Live**: All records carry `source_attribution`, `verification_status` (`verified|unverified|provisional|live|unavailable`), `is_live`, and `last_verified_at`. External real-time feeds (Citilinc GPS, ticket booking, live parking slots, EV network APIs) are unconfigured and honestly labelled as static directories.
- **Authorization**: Public read-only `GET /api/v1/services/*`; `POST`/`PATCH /api/v1/services/manage/:module` restricted to `department_admin` and `super_admin`.

## Location Intelligence & Google Maps Integration (`GET /api/v1/services/nearby`)
- **Backend Geo & Nearby API**: `backend/src/services/utils/geo.js` (`isValidCoordPair`, `haversineDistanceKm`), `ServiceValidator.validateNearbyQuery` (`lat` `[-90,90]`, `lng` `[-180,180]`, `radius` `(0,100]` km), `ComplaintValidator` coordinate bounds validation (`lat`/`lng` on `nashik_complaints`), and `GET /api/v1/services/nearby` returning distance-sorted geo-tagged records.
- **Frontend Modules**:
  - `frontend/assets/js/location.js` (`window.NashikLocation`): consent-only `getCurrentPosition()`, `calculateDistance()`, `formatDistance()`, `validateCoordinates()`, `buildDirectionsUrl()`, and `NASHIK_PRESETS` manual fallback.
  - `frontend/assets/js/maps.js` (`window.NashikMaps`): Google Maps JS API loader when `window.NASHIK_CONFIG.GOOGLE_MAPS_API_KEY` is configured, with graceful fallback (`Embedded Map Unavailable` + external directions link) when unconfigured.
  - `frontend/assets/js/nearby-services.js`: powers `location.html` and `nearby-services.html`.
- **Privacy & Safety**: Geolocation is never requested automatically on page load and coordinates are only attached to complaints when explicitly confirmed by the user.
