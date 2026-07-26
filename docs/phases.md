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
