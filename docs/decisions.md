# Decision Log — ClaimDesk

This file is the **source of truth** for every architectural decision. Not the chat, not the AI's memory.
Every decision records: what was chosen, what was rejected, and *why*.

Format: `[phase] decision — alternatives considered — reason (decided by: user / agent-recommendation-approved-by-user)`

---

## Phase 0 — Project bootstrap (2026-12-12)

### D0.1 — Backend: Python + FastAPI
- **Alternatives considered:** Node.js + Express; Python stdlib only (like the provided `server_stub.py`).
- **Reason:** Lightweight, minimal files, SQLite support is built into Python's stdlib, runs easily on Windows, aligns with the Python-based `check_practice.py` judge script and the provided Python starter stub. Stdlib-only was rejected as too much manual plumbing for routing/JSON; Node rejected because the rest of the toolchain is Python.
- **Decided by:** user (approved agent recommendation).

### D0.2 — Frontends: plain HTML/CSS/JS, no framework
- **Alternatives considered:** React (Vite); Vue/Svelte (Vite).
- **Reason:** Zero build step, zero node_modules, nothing to break at the 16:00 code freeze. Level 1 is judged on product taste (copy, hierarchy, empty states, mobile width), not the framework. Fastest iteration for a one-day buildathon.
- **Decided by:** user (approved agent recommendation).

### D0.3 — Ports: customer 3000, ops 3001, backend 8000
- **Alternatives considered:** 5173/5174/8000 (Vite defaults).
- **Reason:** 3000/3001/8000 match the ports used in the problem statement's examples and the README template table — zero surprise for judges.
- **Decided by:** user (delegated port choice to agent, confirmed 3000/3001/8000).

### D0.4 — Three separate server processes
- **Reason:** The brief explicitly requires it: customer app, ops app and backend each running on their own port, frontends talking to the shared backend. Each frontend is served by its own tiny static server (`python -m http.server`).
- **Decided by:** user.

### D0.5 — Database: SQLite, file-backed (`backend/claimdesk.db`)
- **Alternatives considered:** Postgres (overkill, install burden); in-memory (fails "data survives a restart").
- **Reason:** The brief says "SQLite is fine"; it's file-backed so data survives restarts, and it needs zero setup.
- **Decided by:** user (specified in instructions).

### D0.6 — CORS enabled on the backend
- **Reason:** Technical necessity, not a preference. Frontends on ports 3000/3001 are different origins from the API on 8000; browsers block cross-origin fetches unless the API allows them explicitly.
- **Decided by:** agent (stated to user as necessity).

### D0.7 — Docs are the source of truth
- **Reason:** User directive. Every architectural decision, every phase, every increment is documented in `docs/` markdown files so any future session/agent reads these files instead of relying on conversation memory.
- **Decided by:** user.
