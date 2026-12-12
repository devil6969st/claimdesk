# HANDOFF — ClaimDesk (ACKO AI-led Buildathon, 12 Dec 2026)

**Read this file first.** It is the entry point for any AI model (or human) taking
over this project. Everything below is backed by the files in `docs/` — those files,
not any chat history, are the source of truth.

---

## 1. How to work with the user (non-negotiable)

- **The user makes every architectural decision.** You never decide, never assume.
  You ask, analyze, recommend (with trade-offs), and the user chooses. Present
  options as multiple-choice with a recommended option and the reason.
- **Do not read files without permission.** Only read what the user asks you to
  read or what executing an agreed task requires (e.g., code you must edit).
- **Restate the user's direction in your own words before acting**; let them
  correct discrepancies.
- **Explain every tool/concept in plain terms** and why it's relevant here.
- **Go iteratively:** minimum working increment → user confirms → commit → next.
  Every working increment is committed to git with a descriptive message.
- **Never squash, rebase, or force-push** — the judges read the commit history.
- **This repo is public**: no secrets in code. (The ACKO LLM key lives in an
  environment variable, never in the repo.)

## 2. What the project is

ClaimDesk: a car-insurance claims product with **three separately running parts**:

| Part          | Port | Stack                              |
| ------------- | ---- | ---------------------------------- |
| Customer app  | 3000 | plain HTML/CSS/JS (`python -m http.server`) |
| Ops app       | 3001 | plain HTML/CSS/JS (`python -m http.server`) |
| Backend API   | 8000 | FastAPI + SQLite (`uvicorn`)      |

Both frontends fetch the backend at `http://localhost:8000`; only the backend
touches the database (`backend/claimdesk.db`). CORS is enabled for exactly the
two frontend origins.

The brief has 3 levels: **L1 ship the app (50%)**, **L2 automate triage/payout/
notifications/SLA (30%)**, **L3 an AI agent (20%)**. L2 must be plain code, no LLM.
Level 1 is built end-to-end (backend claim API + both UIs). Level 2's engine,
outbox, SLA job and decision endpoint are built and pass 7/7 practice claims;
the L2 UI panels are next.
Full brief: `S:\ACKO\ACKO buildathon\1-Problem-Statement.pdf`
and `2-Rules-and-API-Contract.pdf` (ask user permission to read; the rules text
is also summarized across docs). API contract (mandatory for L2 scoring):
`POST /api/admin/reset`, `POST /api/claims`, `POST /api/admin/run-sla` —
exact field names in the PDF Part C and in `backend/data/practice_expected.json`.

## 3. Repo layout

```
claimdesk/
├── backend/
│   ├── main.py            # FastAPI app: /api/health, /api/admin/reset
│   ├── db.py              # schema D3.1-D3.6, seeding, reset (docstrings explain)
│   ├── claimdesk.db       # SQLite (gitignored, generated)
│   └── data/              # vendored kit: policies, garages, seed_claims,
│                          # practice_claims, practice_expected, check_practice.py
├── customer/              # full customer app (plate entry, dashboard, filing, tracking)
├── ops/                   # full ops app (queue, filters, claim detail, status actions)
├── docs/                  # ← THE SOURCE OF TRUTH (see §4)
├── start-all.bat          # starts all three servers
└── README.md
```

Run: `start-all.bat` (or `cd backend && python -m uvicorn main:app --port 8000`,
plus `python -m http.server 3000` / `3001` in customer/ and ops/).
Python 3.14 with fastapi + uvicorn already installed on this machine.

## 4. Docs index — read in this order

| File                       | What it holds                                        |
| -------------------------- | ---------------------------------------------------- |
| `docs/decisions.md`        | All decisions D0.x–D5.x with reasons                 |
| `docs/customer-flow.md`   | Customer app model: D1.x, D2.x (entry, cascade, tracking) |
| `docs/ops-flow.md`        | Ops app model: O1.x (queue), O2.x (detail), deferred DF.1–DF.3 |
| `docs/schema.md`           | Full database schema (now 9 tables), decisions D3.x and L2 additions |
| `docs/architecture.md`    | Topology, ports, directory layout, endpoint list     |
| `.plans/l2-engine-plan.md` | Full L2 decision record: rules, rejected options, build plan |
| `.plans/name-login-plan.md` | D6 login + car selector record: options, API shape, build plan |

Every decision ID (D0.1 … D3.6, O1.x, DF.x) records what was chosen, the
alternatives rejected, and why. **Do not contradict them without the user's
explicit new decision** — if the user changes course, add a superseding decision
line to the relevant doc, never silently edit history.

## 5. Decisions in one paragraph each

**Customer app:** one HTML file, cascade of screens shown one at a time
(D2.0/D2.1). Entry = type your **first name** (demo login, no password; D6.1/D6.2)
→ `GET /api/customers?name=` returns every policy and claim → a "Your car"
dropdown in the header switches between cars (D6.5/D6.6) → dashboard: car+policy
summary, Active/Finished claims tabs (finished shows paid / not paid / yet to pay,
D2.10), compact in-progress cards (stage progress bar, click → full tracking
screen), File-a-claim button. Expired policy blocks filing with plain-words reason
(D2.11) but stays selectable for tracking (D6.8). Filing = 5 steps (car context →
what happened → car/garage + declarations + 6-option cause → documents →
estimate), progress bar, localStorage draft cleared on submit and on switching car
or customer (D2.2/D2.3/D6.9). Theft hides the estimate step (D1.3); garage
dropdown ordered by reg-state→city mapping
(KA→Bengaluru, MH→Pune, TS→Hyderabad, TN→Chennai, DL→Delhi, WB→Kolkata,
RJ→Jaipur, GJ→Ahmedabad, KL→Kochi; D1.2). Tracking screen = plain-words status +
payout estimate, "what happens next" roadmap, event timeline, prominent
"we still need from you" panel when docs missing (D2.6/D2.7).

**Ops app:** dense table queue (O1.1). Primary axis = ownership: waiting-on-ops
(MANUAL_REVIEW, SENIOR_REVIEW, REJECT_RECOMMENDED) vs waiting-on-customer
(DOCS_PENDING, CUSTOMER_CONFIRMATION_PENDING) vs no-action. Default view =
waiting on ops (O1.3); sort oldest first (O1.4); filters: ownership + status +
type + flags + search (O1.5). Claim detail: header + two-column body (O2.1),
engine summary line + expandable per-line maths (O2.2), guided status dropdown
(valid transitions only) + required note, every change an audit event (O2.3),
REJECT_RECOMMENDED gets explicit Confirm-rejection / Override buttons (O2.4).
Deferred to L2 phase: SLA breach UI, outbox visibility, NCB advisory treatment
(DF.1–DF.3).

**Database:** 7 tables — policies (vehicle flat, reg_no unique lookup key),
garages, claims (declarations flattened to columns; stored status, payout,
SLA counters, triage_reason), claim_lines, claim_documents, claim_flags,
claim_events (one table serves customer timeline AND ops audit trail). Computed
results stored at triage time. Customer-filed claims continue the CL-XXXX
sequence from the DB max; judge-supplied claim_ids accepted as-is (D3.6).

## 6. Current state (Level 1 + L2 API + name login, 2026-12-12)

**Working and verified:**
- All three servers run on their ports.
- Schema + seeding from vendored kit JSON (14 policies — 12 kit + 2 added for the
  login demo, 11 garages, 13 claims, 36 lines, 39 docs, 26 events).
- `POST /api/admin/reset` restores exact seed data. ✔ verified
- Data survives a server restart (no reseed on non-empty DB). ✔ verified again
  after filing a new claim.
- Full Level 1 claim API (D4.1): policy-by-plate, garages, claim list scoped or
  not, detail with children, filing, ops status change with audit.
- **Level 2 engine built** (`backend/engine.py`, D5.1): payout maths, B2 flags,
  R1–R8 triage, triage_reason, notification outbox, `POST /api/admin/run-sla`
  (S1–S3), customer decision endpoint, assessment JSON. ✔
  `python backend/data/check_practice.py http://localhost:8000` → **7/7 PASS**.
  SLA verified: 12-12 18:00 gives CL-0111 REMINDER_SENT, CL-0113 AUTO_CLOSED,
  CL-0115 SLA_BREACH; a second run at the same moment is empty (D5.9); +72h
  reminds again; +15d closes CL-0114. Decision verified accept→APPROVED and
  decline→AUTO_CLOSED; settle inherits the estimate (PC-1 → ₹6,750).
- A customer-filed claim now gets its triaged status (no more MANUAL_REVIEW
  placeholder) and appears in the ops queue; `PATCH` still enforces the
  transition map (D4.3) and requires a note.
- `GET /api/claims/{id}` also returns `assessment` (the stored maths) and
  `notifications`; `missing_documents` now matches the engine's R3.
- `PATCH` accepts `approved_amount_inr`, required on SETTLED only when the claim
  was never assessed (seed claims) (D4.6).
- **Customer UI** per docs/customer-flow.md, now with the D6 login: name-only
  demo login → `GET /api/customers?name=` → "Your car" dropdown of every policy
  → the existing dashboard/filing cascade/tracking per selected car. ✔ browser
  verified: `neha` shows Baleno + Venue; Venue starts with no claims; Priyanka
  shows Creta (active) and Swift (expired, filing blocked); Rohit's single
  expired car is preselected; unknown name gives a plain error; refresh keeps the
  session; switching customer mid-draft clears the draft; a claim filed on the
  new Venue (CL-0117) came back FAST_TRACK_APPROVED ₹11,000 and appeared in ops.
- **D7 UI changes** (same day): filing step 3 now asks **location first** and
  lists only garages in that city (reg-based sort removed, D7.1); step 4 shows
  **only the documents the claim type requires**, each with a one-line reason and
  a contextual "who was driving" licence hint (D7.2); theft claims show a
  compulsory "verified by ops before any payout / amount is an estimate" note on
  the theft step, the confirmation screen and tracking, and land in
  SENIOR_REVIEW (D7.3). ✔ verified: Bengaluru→2 garages, Mumbai→Andheri only,
  Pune→Baner; accident shows 4 docs, theft shows RC/licence/FIR/both keys; theft
  submit → CL-0117 SENIOR_REVIEW with both verification panels; accident with one
  doc → DOCS_PENDING with per-document hints; no console errors.
- **Ops UI built** per docs/ops-flow.md: queue, filters, detail, guided status
  actions, audit trail. ✔ verified end-to-end (15 claims after the two new
  customer claims; queue unaffected by the login change).

**Not built yet (next session):**
- Ops L2 surfaces: O2.2 maths panel, DF.1 SLA badge/filter, DF.3 NCB panel
  (D5.14). The data is all in the detail response already.
- Customer L2 surfaces: full new-status treatment + NCB advisory panel with
  accept/decline buttons (D5.15).
- DF.2 outbox visibility (deferred by decision).
- Level 3 agent (requires PO go-ahead; not started — do not start).

## 7. What comes next (in order)

1. **UI pass for L2** (D5.14/D5.15): ops maths + SLA badge/filter + NCB panel;
   customer status copy/roadmap, payout from `estimated_payable_inr`, NCB
   advisory panel wired to `POST /api/claims/{id}/decision`.
2. Level 3 (only after PO go-ahead).
3. **README** 3-command run + architecture diagram + API docs — still skeletal.
Also outstanding for submission: `PRODUCT_NOTE.md` (deadline 11:30), the public
repo push (never squash/rebase/force-push), the decision log, and the exported,
unedited OpenCode session logs.

## 8. Gotchas

- Windows machine (paths, .bat). PowerShell quoting mangles inline Python —
  write a temp .py file under `C:\Users\shank\AppData\Local\Temp\opencode\` and
  run it instead.
- The SQLite `claims.estimated_payable_inr` / `triage_reason` / `claim_flags`
  are NULL/empty on seed claims — that's correct and deliberate (D5.3). Only
  newly filed claims are assessed.
- The engine receives same-policy history only; callers must filter by policy
  before calling `engine.triage` (db.create_claim does).
- `zero_dep_addon` / `network` / booleans are stored as INTEGER 0/1.
- Timestamps are IST strings with no timezone suffix — keep that convention.
- The judges' hidden claims differ from practice claims; nothing may be
  hard-coded to pass practice cases.
- The customer login is **not authentication** (D6.2): `GET /api/customers?name=`
  returns everything for a first name. Two different people with the same first
  name would merge (D6.4) — acceptable for the demo, documented in the plan.
- The customer app keys the session on `claimdesk.name` and
  `claimdesk.policy_no`; a stale plate key (`claimdesk.plate`) may linger in
  browsers from before D6 and is simply ignored.
- `GET /api/policies?reg_no=` still works and is used by tests/`check_practice`
  flows; don't delete it just because the UI stopped using it.
- The customer's document list (`DOCS_BY_TYPE` in `customer/app.js`) mirrors
  `engine.REQUIRED_DOCUMENTS` (B1). If B1 changes, update both.
- Garage cities are derived from `/api/garages`; a city with no garage cannot be
  selected, so every location always has at least one garage.
- Budget: $20 LLM credit total for the day (OpenCode + any app LLM calls in L3).
