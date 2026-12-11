# Nashik One — Database Architecture (Phase 2.0)

## Overview
The database layer is built using **Drizzle ORM** connected to **Supabase PostgreSQL**.
It lives under `backend/src/database/` and is the **only** layer allowed to touch the database.

---

## Folder Structure

```text
backend/src/
├── database/
│   ├── connection.js       # DatabaseManager — singleton connection pool + health + transactions
│   └── schema/
│       └── index.js        # All table & enum definitions (Drizzle, CommonJS)
└── repositories/
    └── BaseRepository.js   # Generic CRUD + paginate base class
```

---

## Connection Flow

```
server.js
  └─▶ DatabaseManager.connect()
        ├── Reads SUPABASE_URL + SUPABASE_KEY from env.js
        ├── Creates postgres() connection pool (max 10, idle_timeout 30s)
        ├── Drizzle ORM wraps the pool: drizzle(client, { schema })
        └── Singleton _db stored in module scope

Request arrives
  └─▶ Repository method calls this.db  (DatabaseManager.getDb())
        └─▶ Drizzle executes SQL via prepared statements
              └─▶ Supabase PostgreSQL
```

---

## Repository Pattern

All data access is channelled through `BaseRepository`, which wraps Drizzle ORM operations in a consistent, reusable API.

| Method | Signature | Description |
|---|---|---|
| `findById` | `(id: string)` | Fetch single record by UUID |
| `findAll` | `({ orderBy?, direction? })` | Fetch all records with optional sort |
| `create` | `(data: object)` | Insert a new record |
| `update` | `(id, data: object)` | Partial update by UUID (auto-sets `updatedAt`) |
| `delete` | `(id: string)` | Delete by UUID, returns the deleted row |
| `exists` | `(id: string)` | Returns `true`/`false` — avoids fetching full rows for existence checks |
| `paginate` | `({ page?, limit?, where?, orderBy?, direction? })` | Returns `{ data[], meta: { total, page, limit, totalPages } }` |

**Domain repositories** (e.g., `UsersRepository`, `ComplaintsRepository`) extend `BaseRepository`, add a table reference in their constructor, and may override or extend methods with table-specific logic.

---

## Future Tables

| Table | Purpose |
|---|---|
| `nashik_users` | Citizen/operator/admin profiles (mirrors Supabase auth.users) |
| `nashik_departments` | Municipal departments |
| `nashik_department_members` | Staff assignments to departments |
| `nashik_complaints` | Core complaint records |
| `nashik_complaint_media` | Image/video/document attachments |
| `nashik_complaint_updates` | Unified event timeline (status changes, comments, AI events) |
| `nashik_complaint_assignments` | Department/operator assignment audit trail |
| `nashik_complaint_verifications` | Complaint verification records |
| `nashik_complaint_ai_analysis` | Gemini AI categorisation output |
| `nashik_complaint_upvotes` | Citizen upvotes (composite PK) |
| `nashik_notifications` | System/user notifications |

---

## Health Check Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Server liveness — always responds if Express is running |
| `GET /api/health/database` | Database liveness — runs `SELECT 1` and returns latency |

---

## Error Handling

- **Missing env vars**: `DatabaseManager.connect()` throws immediately at startup.
- **Connection failure**: `healthCheck()` returns `{ status: 'disconnected', error: ... }` without crashing.
- **Graceful shutdown**: `server.js` listens for `SIGTERM`/`SIGINT` and calls `DatabaseManager.disconnect()` to cleanly drain the pool.

---

## Security Notes
- SQL Injection: mitigated by Drizzle ORM's parameterised queries — no raw SQL interpolation.
- Credentials: never hardcoded. Read exclusively from `.env` via `config/env.js`.
