# Architecture — ClaimDesk (Phase 0 skeleton)

## Topology

| Part            | What it is                                  | Port | Runs as                          |
| --------------- | ------------------------------------------- | ---- | -------------------------------- |
| Customer app    | Frontend for the policyholder               | 3000 | `python -m http.server 3000`     |
| Ops app         | Frontend for the claims team                | 3001 | `python -m http.server 3001`     |
| Backend API     | FastAPI + SQLite (the single database)     | 8000 | `uvicorn main:app --port 8000`   |

Both frontends talk to the backend at `http://localhost:8000` via `fetch`.
The backend is the only process that touches the database.

```
customer/index.html  ──fetch──►  localhost:8000/api/…  ──►  SQLite (backend/claimdesk.db)
ops/index.html       ──fetch──►  localhost:8000/api/…  ──►  (same DB, same file)
```

## Directory layout

```
claimdesk/
├── backend/
│   ├── main.py            # FastAPI app: health endpoint, SQLite init
│   ├── db.py              # SQLite connection + schema (claims table, minimal)
│   └── claimdesk.db       # SQLite database file (created on first run)
├── customer/
│   ├── index.html        # Customer frontend (skeleton, no functionality)
│   └── app.js            # Talks to backend, displays backend health/status
├── ops/
│   ├── index.html        # Ops frontend (skeleton, no functionality)
│   └── app.js
├── start-all.bat         # Starts all three servers (Windows)
├── docs/
│   ├── decisions.md      # Decision log — source of truth for decisions
│   └── architecture.md   # This file — structure, ports, how things talk
└── README.md             # How to run (3 commands or fewer)
```

## Phase 0 scope (this increment)

- Three servers running on their own ports.
- Backend creates and opens a SQLite database; exposes `GET /api/health` (reports DB reachable + row counts).
- Both frontends fetch `/api/health` on load and display the result — proving frontend ↔ backend wiring works.
- **No claim functionality yet.** Filing, tracking, queue, filters: all later phases.
