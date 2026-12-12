# Architecture — ClaimDesk (L1 + L2 API + D6/D7 UI)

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
│   ├── main.py            # FastAPI app: health/reset + claim API
│   ├── db.py              # SQLite connection + schema + claim reads/writes
│   ├── engine.py          # Level 2 rules: payout maths, flags, R1-R8, SLA
│   └── claimdesk.db       # SQLite database file (created on first run)
├── customer/
│   ├── index.html        # Customer app: entry, dashboard, filing cascade, tracking
│   ├── app.js            # All customer behaviour, draft in localStorage
│   └── style.css
├── ops/
│   ├── index.html        # Ops app: queue, filters, claim detail
│   ├── app.js            # Queue filtering, detail render, status actions
│   └── style.css
├── start-all.bat         # Starts all three servers (Windows)
├── docs/
│   ├── decisions.md      # Decision log — source of truth for decisions
│   └── architecture.md   # This file — structure, ports, how things talk
└── README.md             # How to run (3 commands or fewer)
```

## Phase 0 scope (done)

- Three servers running on their own ports.
- Backend creates and opens a SQLite database; exposes `GET /api/health` (reports DB reachable + row counts).
- Both frontends fetch `/api/health` on load and display the result — proving frontend ↔ backend wiring works.

## Phase 1 scope (done) — claim API + both UIs, no triage yet

Everything below runs on port 8000; both frontends are built and consume it.

| Method | Path | Purpose |
| ------ | ---- | ------- |
| GET | `/api/health` | liveness + row counts |
| POST | `/api/admin/reset` | restore exact seed data (contract) |
| GET | `/api/policies?reg_no=` | plate → policy + `active` for today (kept for the contract; unused by the UI since D6.1) |
| GET | `/api/customers?name=` | demo login: customer + all policies + all claims (D6.6) |
| GET | `/api/garages` | filing dropdown (city, network flag) |
| GET | `/api/claims` | all claims, newest first (ops queue) |
| GET | `/api/claims?reg_no=` | one vehicle's claims (API; the UI groups the portfolio payload instead) |
| GET | `/api/claims/{claim_id}` | detail: claim, policy, garage, lines, docs, flags, events, `next_statuses` |
| POST | `/api/claims` | file a claim (contract shape; `claim_id` optional) |
| PATCH | `/api/claims/{claim_id}` | ops status change + required note + audit event (D4.3); optional `approved_amount_inr`, required on SETTLED when no engine payout exists (D4.6) |

A filed claim is inserted with the `MANUAL_REVIEW` placeholder and triaged in the
same transaction (D4.2/D5.1), so it appears in the ops queue already carrying its
engine status, `estimated_payable_inr`, `flags`, `missing_documents` and
`notifications`.

## Customer identity (D6)

The customer app starts at a **name login** (no password, demo-labelled) and
fetches one `GET /api/customers?name=` payload containing every policy and claim.
A "Your car" dropdown in the header switches the dashboard between cars; expired
cars stay selectable for tracking but block filing. The name and selected policy
are kept in localStorage. Record: `.plans/name-login-plan.md`.

## Filing (D7)

Filing is entirely client-side until submit; the only network calls are
`GET /api/garages` and `POST /api/claims`. Step 3 asks the location first and then
lists only garages in that city (D7.1); the location is **not persisted** in the
claim. Step 4 renders only the B1 documents required by the claim type (D7.2).
Theft hides the estimate step and the UI states that payment happens only after ops
verify the claim (D7.3).

## Level 2 (done) — triage, outbox, SLA

| Method | Path | Purpose |
| ------ | ---- | ------- |
| POST | `/api/admin/run-sla` | B5 job at a given `now`: reminders, auto-close, breach alerts |
| POST | `/api/claims/{claim_id}/decision` | customer accepts or declines the NCB trade-off (D5.13) |
| PATCH | `/api/claims/{claim_id}/checks` | ops verifies the three declarations: Pending / Verified / Issue + note (D7.5) |

A filed claim is triaged in the same transaction (`engine.triage`); the response
carries status, flags, estimated payout, missing docs and notification templates.
`GET /api/claims/{id}` adds `assessment` (per-line maths) and the outbox rows.
Seed claims stay as pre-triaged fixtures (D5.3). Still to come: the ops
maths/SLA/NCB panels and the customer L2 surfaces (D5.14/D5.15).

## Not in this phase

Level 3 (agent, needs PO go-ahead) and the deferred DF.2 outbox panel.
