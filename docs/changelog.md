# Nashik One - Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
