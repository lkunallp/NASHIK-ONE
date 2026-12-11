# Nashik One - Backend Architecture Phase 1.0

## Folder Structure
The backend follows a strict decoupled Layered Pattern to separate concerns and ensure testability and maintainability.

```text
backend/
├── .env.example
├── package.json
└── src/
    ├── app.js           # Express Application configuration and middlewares
    ├── server.js        # Server entry point
    ├── config/          # Environment variables validation and loading
    ├── routes/          # Express route definitions (API Endpoints)
    ├── controllers/     # Request handlers (parsing, validation, responding)
    ├── services/        # Core business logic and AI integration
    ├── repositories/    # Database queries and Data Access Layer
    ├── middleware/      # Custom middlewares (Auth, Validation)
    ├── validators/      # Zod validation schemas
    ├── utils/           # Utility functions (Loggers, Helpers)
    └── uploads/         # Temporary local storage for Multer before Cloudinary upload
```

## Middleware Flow
1. **Security**: `helmet()` sets HTTP headers to protect against common web vulnerabilities.
2. **CORS**: `cors()` enables cross-origin requests from our frontend SPA.
3. **Rate Limiting**: `express-rate-limit` prevents brute-force and DDoS attacks.
4. **Logging**: `morgan('dev')` provides concise HTTP request logging.
5. **Parsers**: `express.json()` and `express.urlencoded()` parse the body, `cookie-parser()` parses cookies.
6. **Compression**: `compression()` decreases response body size for faster transmission.
7. **Sanitization**: `xss-clean` and `hpp` clean user input to prevent Cross-Site Scripting and HTTP Parameter Pollution.
8. **Routing**: API Routes are processed.
9. **Fallback**: Any unmatched routes fall through to the **404 Handler**.
10. **Global Error Handler**: Catches any unhandled errors, formats them as standardized JSON, and sends a graceful response.

## Request Lifecycle
1. **Client** makes an HTTP request to an `/api/*` endpoint.
2. The request passes through global security and parsing **Middlewares**.
3. **Router** matches the URL to a specific **Controller** method.
4. (Future) **Middleware** validates the JWT token and the request payload (Validators).
5. **Controller** extracts data and calls the appropriate **Service** method.
6. **Service** executes pure business logic (e.g., AI triage) and calls the **Repository** to interact with the database.
7. **Repository** executes Drizzle ORM queries against Supabase PostgreSQL and returns data.
8. **Service** returns processed data to the **Controller**.
9. **Controller** sends a formatted JSON response back to the **Client**.

## Error Handling
- **404 Not Found**: A dedicated middleware catches unknown routes and returns a standardized JSON object.
- **Global Error Handling**: The global error handling middleware guarantees that the app never crashes from synchronous request errors. In `development` mode, it returns full stack traces; in `production`, it suppresses sensitive details.
- **Unhandled Rejections**: The `server.js` listens for `unhandledRejection` globally and gracefully shuts down the server.

## Future Modules
- **Authentication**: JWT token issuance and Supabase integration.
- **AI Triage**: Google Gemini integration for complaint categorization.
- **Image Storage**: Cloudinary integration for handling file uploads.
- **Mapping**: Google Maps API for geolocation parsing.
- **Notifications**: System alerts for real-time tracking.
