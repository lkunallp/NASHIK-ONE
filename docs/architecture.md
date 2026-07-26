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
