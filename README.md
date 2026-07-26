# Nashik One

A premier smart city digital platform designed to seamlessly connect citizens with municipal departments. Nashik One provides an intuitive interface for issue reporting, tracking, and resolution, powered by an AI processing engine and a robust backend architecture.

## Features
- **Citizen Portal**: Report issues, upload multi-image proofs, track complaint timelines.
- **Department Portal**: Role-based access for operators to manage, assign, and resolve civic tickets.
- **AI Triage**: Automated categorization, severity detection, and intelligent department assignment using Google Gemini.
- **Real-Time Dashboards**: Interactive Chart.js analytics for department insights.

## Technology Stack
- **Frontend**: Pure HTML5, CSS3, Vanilla JavaScript (ES6). Decoupled Component Injection Architecture. No React/Tailwind.
- **Backend**: Node.js, Express.js.
- **Database**: PostgreSQL (Supabase) via Drizzle ORM.
- **AI**: Google Generative AI (`gemini-1.5-flash`).

## Folder Structure
```text
NASHIK-ONE/
├── docs/           # Architecture, Rules, PRD, and Phase trackers
├── frontend/       # Vanilla SPA, CSS Design System, Components, Assets
└── backend/        # Express API, DB schemas, Services, Repositories
```

## Installation
1. Clone the repository.
2. Navigate to `/backend` and run `npm install`.
3. Configure your `.env` variables for Supabase and Gemini.

## Running Locally
**Backend**:
```bash
cd backend
npm run dev
```

**Frontend**:
Serve the `frontend` folder using any static web server to avoid CORS issues:
```bash
cd frontend
python3 -m http.server 8000
```
Then navigate to `http://localhost:8000`.

## Screenshots Placeholder
*(Add product screenshots here once deployed)*

## Contributors
- DeepMind Agentic Assistant
- Kunal Patle

## License
MIT License

## Future Scope
- Native iOS/Android apps
- Multi-lingual Support
- IoT Sensor Integrations
