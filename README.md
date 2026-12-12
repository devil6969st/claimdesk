# ClaimDesk

Claims experience for car insurance: a customer app for filing and tracking, an
ops console for the claims team, and one shared backend + SQLite database.

## Run it — 3 commands

```
pip install -r requirements.txt
start-all.bat
```

That's it. `start-all.bat` opens three windows (backend, customer app, ops app).
A fresh clone creates `backend/claimdesk.db` and seeds it from the kit JSON on
first start.

| Part          | URL                     |
| ------------- | ----------------------- |
| Customer app  | http://localhost:3000   |
| Ops app       | http://localhost:3001   |
| Backend API   | http://localhost:8000   |
| Health check  | http://localhost:8000/api/health |

Not on Windows? Run the three lines the batch file runs:

```
cd backend && python -m uvicorn main:app --port 8000
cd customer && python -m http.server 3000
cd ops && python -m http.server 3001
```

**Demo logins (customer app)** — no password; these are demo identities, not
authentication:

- **Neha** — two active cars (Baleno with claims, Venue with none)
- **Priyanka** — Creta (active) + Swift (expired)
- **Rohit** — one expired car (filing blocked, tracking available)

**Reset** to the seed data at any time: `POST /api/admin/reset` with `{}`.
**Score Level 2**: `python backend/data/check_practice.py http://localhost:8000`.

## Architecture

```mermaid
flowchart LR
  C["Customer app<br/>:3000<br/>static HTML/JS"]
  O["Ops app<br/>:3001<br/>static HTML/JS"]
  B["Backend API<br/>:8000<br/>FastAPI + engine.py"]
  D[("SQLite<br/>backend/claimdesk.db")]

  C -- "fetch /api/*" --> B
  O -- "fetch /api/*" --> B
  B -- "sqlite3" --> D
  B -- "triage, flags,<br/>payout, SLA job" --> B
```

- Both frontends are plain HTML/CSS/JS served by `http.server`; they only talk to
  the backend over JSON.
- The backend is the **only** process that touches the database, and it owns the
  Level 2 maths (`backend/engine.py`): document check, depreciation, zero-dep,
  deductible, IDV cap, flags, R1–R8 triage, notifications outbox and the SLA job.
- A claim is triaged inside the same transaction that files it, so it lands in
  the ops queue already carrying its status, estimated payout, flags and
  missing documents.

```
claimdesk/
├── backend/     main.py (routes) · db.py (SQLite) · engine.py (L2 rules) · data/
├── customer/    index.html · app.js · style.css
├── ops/         index.html · app.js · style.css
├── docs/        HANDOFF, decisions, flows, schema, architecture
├── .plans/      full decision records
├── PRODUCT_NOTE.md · DECISION_LOG.md · README.md
└── start-all.bat · requirements.txt
```

## API documentation

Base URL: **http://localhost:8000** — JSON in, JSON out. Field names follow the
brief's contract exactly.

### `GET /api/health`
Liveness plus database row counts.
- Request: none
- Response: `{"status": "ok", "database": {"exists": true, "row_counts": {...}}}`
- Example: `curl http://localhost:8000/api/health`

### `POST /api/admin/reset`
Restores the database to exactly the seed data.
- Request body: `{}`
- Response: `{"status": "reset", "database": {...}}`
- Example: `curl -X POST http://localhost:8000/api/admin/reset -H "Content-Type: application/json" -d "{}"`

### `GET /api/policies?reg_no=`
Policy by number plate, with whether it is active today.
- Request: query `reg_no`
- Response: `{"policy": {...}, "today": "2026-12-12", "active": true}`
- Example: `curl "http://localhost:8000/api/policies?reg_no=WB-06-AB-3344"`
- 404 if no policy matches.

### `GET /api/customers?name=`
Demo login: the customer, every policy they hold, and every claim on those
policies (active and expired, all statuses).
- Request: query `name` (first name, case/whitespace-insensitive)
- Response:
  `{"customer": {"first_name": "Neha"}, "today": "...", "policies": [{"policy": {...}, "active": true}], "claims": [{...}]}`
- Example: `curl "http://localhost:8000/api/customers?name=Neha"`
- 404 if no holder matches.

### `GET /api/garages`
Garage choices for filing: id, name, city, and whether it is in the network
(cashless).
- Request: none
- Response: `{"garages": [{"garage_id": "G-02", "name": "Hebbal Car Clinic", "city": "Bengaluru", "network": false}]}`
- Example: `curl http://localhost:8000/api/garages`

### `GET /api/claims`
Every claim, newest first (ops queue).
- Request: optional query `reg_no` to filter by vehicle
- Response: `{"claims": [{"claim_id", "policy_no", "claim_type", "status", "estimated_payable_inr", "flags", "holder_first_name", "make_model", "garage_name", ...}]}`
- Example: `curl http://localhost:8000/api/claims`

### `GET /api/claims/{claim_id}`
Full claim detail.
- Request: path `claim_id`
- Response: `{"claim": {...}, "policy": {...}, "garage": {...}, "lines": [...], "documents": ["RC", ...], "missing_documents": [...], "flags": [{"code", "reason"}], "events": [...], "assessment": {...}, "notifications": [...], "declaration_checks": [...], "next_statuses": ["SENIOR_REVIEW"]}`
- `assessment` holds the Level 2 maths (per-line depreciation, gross,
  deductible, IDV cap, rule fired). Seed claims have no assessment.
- Example: `curl http://localhost:8000/api/claims/CL-0101`

### `POST /api/claims`
Files a claim and triages it immediately.
- Request body:

```json
{
  "policy_no": "MP-1013",
  "claim_type": "theft",
  "incident_date": "2026-12-12",
  "reported_at": "2026-12-12T17:00:00",
  "garage_id": "G-02",
  "description": "Taken from the office car park.",
  "declarations": {
    "driver_had_valid_licence": true,
    "alcohol_involved": false,
    "commercial_use": false,
    "cause": "theft"
  },
  "documents_submitted": ["RC", "DRIVING_LICENCE", "FIR", "BOTH_KEYS"],
  "estimate": [{"item": "Vehicle (theft)", "part_type": "total", "amount_inr": 350000}]
}
```

- Response (`201`):
  `{"claim_id": "CL-0117", "status": "SENIOR_REVIEW", "flags": [{"code": "HIGH_VALUE", "reason": "..."}], "estimated_payable_inr": 349000, "missing_documents": [], "notifications": [{"template": "ACK", "recipient": "CUSTOMER"}]}`
- `claim_id` is optional: omit it and the server continues the `CL-XXXX`
  sequence; the practice checker sends its own ids (`PC-1`, …) and they are
  used as-is.
- Example: the body above, `curl -X POST .../api/claims -H "Content-Type: application/json" -d @claim.json`

### `PATCH /api/claims/{claim_id}`
Ops status change, with the audit trail.
- Request body: `{"status": "APPROVED", "note": "Documents verified.", "approved_amount_inr": 12500}`
  (`approved_amount_inr` is optional except when settling a claim that has no
  engine payout)
- Response: the full claim detail (same shape as `GET /api/claims/{claim_id}`),
  including the new `status`, the appended `STATUS_CHANGED` event and
  `next_statuses`
- Invalid transitions are rejected with `400` and the list of allowed next
  statuses.
- Example: `curl -X PATCH .../api/claims/CL-0101 -H "Content-Type: application/json" -d '{"status":"APPROVED","note":"Checked"}'`

### `PATCH /api/claims/{claim_id}/checks`
Ops verification of the three customer declarations.
- Request body:

```json
{"checks": [
  {"check_type": "LICENCE", "status": "VERIFIED", "note": "DL matches the holder"},
  {"check_type": "ALCOHOL", "status": "PENDING"},
  {"check_type": "COMMERCIAL", "status": "ISSUE", "note": "Cab sticker in photo"}
]}
```

- Response: `{"claim_id": "CL-0101", "declaration_checks": [{"check_type", "label", "status", "note", "updated_at"}]}`
- Each change writes a `DECLARATION_CHECKED` audit event. A missing row means
  `PENDING`; the engine's decision does not depend on these rows.

### `POST /api/claims/{claim_id}/decision`
Customer answers the NCB advisory (`CUSTOMER_CONFIRMATION_PENDING` only).
- Request body: `{"decision": "accept"}` or `{"decision": "decline"}`
- Response: `{"claim": {...}}` — accept → `APPROVED`, decline → `AUTO_CLOSED`
- Example: `curl -X POST .../api/claims/CL-0115/decision -H "Content-Type: application/json" -d '{"decision":"accept"}'`

### `POST /api/admin/run-sla`
Runs the SLA job at a given moment: reminders, auto-close, breach alerts.
- Request body: `{"now": "2026-12-12T18:00:00"}`
- Response: `{"actions": [{"claim_id": "CL-0104", "action": "REMINDER_SENT"}]}`
  where `action` is `REMINDER_SENT`, `AUTO_CLOSED` or `SLA_BREACH`
- Example: `curl -X POST .../api/admin/run-sla -H "Content-Type: application/json" -d '{"now":"2026-12-12T18:00:00"}'`

## Level 3 option

**None.** Levels 1 and 2 are built and verified; Level 3 (agent) is not started —
it needs the PO's go-ahead, and I would have chosen **3B, the claims reviewer
copilot**: for a claim in `MANUAL_REVIEW`/`SENIOR_REVIEW`, an agent that reads the
policy, history and engine assessment through tools, recommends a decision with
clause references, and drafts the customer message for a human to approve.

## What's done, what isn't

- [x] **Level 1** — customer app, ops app, shared backend + SQLite; file → queue
      → status change → customer sees it; reset; data survives restart.
- [x] **Level 2** — document check, payout maths, flags, R1–R8 triage,
      notifications outbox, SLA job, NCB decision — `check_practice.py` **7/7**.
- [x] **Level 2 UI** — engine why-line and maths on the ops detail, missing-docs
      panel, theft verification copy, ops-verified declaration checks shown to
      the customer.
- [ ] **Level 3** — not started (needs PO go-ahead).
- [ ] Deferred: ops SLA badge/filter, outbox panel, customer L2 status treatment.

## Docs

- `docs/HANDOFF.md` — **start here**: takeover guide, current state, invariants
- `docs/decisions.md` — every decision and why (source of truth)
- `docs/customer-flow.md` / `docs/ops-flow.md` — the two product flows
- `docs/schema.md` — all 10 tables
- `docs/architecture.md` — topology, endpoints, directory layout
- `.plans/` — full decision records for the L2 engine and the name login
- `PRODUCT_NOTE.md` · `DECISION_LOG.md` — submission artefacts
- `ai-logs/` — **complete, unedited OpenCode session logs** (JSON = stored data,
  MD = readable rendering of the same); `tools/export_sessions.py` regenerates
  them from the local session store
