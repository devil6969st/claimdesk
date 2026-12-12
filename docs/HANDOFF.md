# HANDOFF — ClaimDesk (ACKO AI-led Buildathon, 12 Dec 2026)

**Read this file first, then the docs in §5.** This is the takeover guide for any AI
model or human joining the project. Everything here is backed by files in the repo;
those files — not chat history — are the source of truth.

Last updated after commit `918a52b` (D7.4 theft routing, D7.5 declaration checks). Git history is the record of
every increment; never squash, rebase or force-push it.

---

## 1. How to work with the user (non-negotiable)

- **The user makes every architectural decision.** Never decide or assume silently.
  Ask, analyse, recommend with trade-offs, and let the user choose. Offer multiple
  choice with a recommended option and the reason.
- **Do not read files without permission.** Read only what the user asks for or what
  an agreed task strictly requires (e.g. code you are about to edit).
- **Restate the user's direction in your own words before acting** so they can correct
  a misunderstanding early.
- **Explain tools and concepts in plain terms** and say why they matter here.
- **Work in minimum working increments:** implement → verify → user confirms → commit
  → next. Every working increment gets a descriptive commit.
- **Changing a previous decision requires a new decision record.** Add a superseding
  line/entry to the relevant doc. Never silently rewrite history.
- **This repo is public:** no secrets in code. The ACKO LLM key is an environment
  variable and must never be committed.
- **Budget:** $20 of LLM credit for the whole day (OpenCode plus any app LLM calls in
  Level 3).

## 2. What the project is

ClaimDesk is a car-insurance claims product with **three separately running parts**:

| Part         | Port | Stack                                        |
| ------------ | ---- | -------------------------------------------- |
| Customer app | 3000 | plain HTML/CSS/JS (`python -m http.server`)  |
| Ops app      | 3001 | plain HTML/CSS/JS (`python -m http.server`)  |
| Backend API  | 8000 | FastAPI + SQLite (`uvicorn`)                 |

Both frontends call the backend at `http://localhost:8000`; only the backend touches
the database (`backend/claimdesk.db`). CORS is enabled for exactly the two frontend
origins.

The brief has three levels:

- **L1 (50%)** — ship the app: customer filing + tracking, ops queue + detail, shared
  API and DB. **Built and verified.**
- **L2 (30%)** — automate triage, payout, notifications and SLA with **plain
  deterministic code, no LLM**. **API/engine built and verified 7/7 practice claims;
  some UI surfaces are still missing (see §9).**
- **L3 (20%)** — an AI agent. **Not started; requires the PO's go-ahead. Do not start
  it without one.**

Brief PDFs live in `S:\ACKO\ACKO buildathon\`:
`1-Problem-Statement.pdf` and `2-Rules-and-API-Contract.pdf`. Ask the user before
reading them. The mandatory contract endpoints are `POST /api/admin/reset`,
`POST /api/claims` and `POST /api/admin/run-sla`; exact field names are in the PDF
and in `backend/data/practice_expected.json`.

## 3. Run it and verify it

Windows, from `S:\ACKO\claimdesk`:

```bat
pip install fastapi uvicorn
start-all.bat
```

- Customer: http://localhost:3000
- Ops: http://localhost:3001
- API health: http://localhost:8000/api/health

Smoke checks after any backend change:

```powershell
# reset to exact seed data
Invoke-RestMethod -Method Post http://localhost:8000/api/admin/reset -ContentType application/json -Body '{}'

# acceptance script — must print PRACTICE: 7/7 claims match
$env:PYTHONIOENCODING="utf-8"
cd backend\data
python check_practice.py http://localhost:8000
```

Expected reset counts: **14 policies, 11 garages, 13 claims, 36 claim_lines,
39 claim_documents, 0 claim_flags, 26 claim_events, 0 claim_assessments,
0 notifications**.

To restart only the backend, kill the listener on 8000 (do **not** use `$pid`, it is
read-only in PowerShell):

```powershell
$c = Get-NetTCPConnection -LocalPort 8000 -State Listen | Select-Object -First 1
Stop-Process -Id $c.OwningProcess -Force
cd backend; python -m uvicorn main:app --port 8000
```

Python 3.14 with fastapi and uvicorn is already installed on this machine.

## 4. Repo layout — where everything lives

```
claimdesk/
├── backend/
│   ├── main.py            # FastAPI app: all HTTP routes, validation, error mapping
│   ├── db.py              # schema, seeding/reset, all SQL reads/writes
│   ├── engine.py          # L2 deterministic rules: payout, flags, R1–R8, SLA
│   ├── claimdesk.db       # SQLite (gitignored, generated on first run)
│   └── data/              # vendored kit JSON + check_practice.py acceptance script
│       ├── policies.json  # 14 policies (12 kit + MP-1013/MP-1014 added in D6.7)
│       ├── garages.json   # 11 garages across 10 cities
│       ├── seed_claims.json        # 13 pre-triaged fixture claims
│       ├── practice_claims.json    # 7 judge practice claims
│       ├── practice_expected.json  # expected triage output per practice claim
│       └── check_practice.py       # posts each PC, compares to expected, prints n/7
├── customer/              # index.html + app.js + style.css (single-page cascade)
├── ops/                   # index.html + app.js + style.css (queue + detail)
├── docs/                  # ← source of truth (index in §5)
├── .plans/                # full decision records for L2 and the D6 login change
├── start-all.bat          # starts all three servers in separate Windows consoles
└── README.md              # 3-command run, ports, demo logins
```

**Frontend shape:** no framework, no build step (D0.2). Each app is one `index.html`
with `<section class="screen">` blocks shown one at a time by `showScreen(name)` in
`app.js`. Customer screens: `screen-entry`, `screen-dashboard`, `screen-file`,
`screen-done`, `screen-track`. State lives in the module-level `state` object; the
filing draft and the session live in `localStorage`.

## 5. Docs index — read in this order

| File | What it holds |
| ---- | ------------- |
| `docs/HANDOFF.md` | This file: working agreement, current state, invariants |
| `docs/decisions.md` | Decision log D0.x, D4.x, D5.x, D6.x, D7.x with reasons |
| `docs/customer-flow.md` | Customer app model, D1.x/D2.x and the D6/D7 changes |
| `docs/ops-flow.md` | Ops app model O1.x/O2.x, deferred DF.1–DF.3 |
| `docs/schema.md` | All 9 tables, D3.x decisions, L2 additions |
| `docs/architecture.md` | Topology, ports, directory layout, endpoint list |
| `.plans/l2-engine-plan.md` | Full L2 record: rules, rejected options, build plan |
| `.plans/name-login-plan.md` | D6 record: options, API shape, build plan |
| `README.md` | Run commands, status checklist, demo names |

**Do not contradict a recorded decision without the user's explicit new decision.**
Add a superseding entry to the relevant doc; never edit the old one into something
else. Some decisions are superseded and are labelled as such:

- D2.4 (File/Track entry), D2.8/D2.9 (plate-first entry) → superseded by **D6.1**.
- D1.2 (reg-state → city garage ordering) → superseded by **D7.1**.
- D4.2 (MANUAL_REVIEW placeholder) → replaced in practice by L2 triage, which runs
  in the same filing transaction (D5.1).
- D4.5 (reg-only identification) → historical; the customer UI now identifies a
  person by name (D6.1). `GET /api/policies?reg_no=` remains for the contract.

## 6. Product behaviour (current, as built)

### Customer app

1. **Demo login by first name** (D6.1/D6.2): no password, no token, labelled "Demo
   login — no password". `GET /api/customers?name=` returns the customer, today's
   date, every policy (`{policy, active}`, active first then policy number) and every
   claim in one payload; unknown name → 404 with "No policies found for that name."
   Name matching ignores case and extra spaces (D6.4). Two different people with the
   same first name merge — a documented demo limitation.
2. **"Your car" dropdown** in the header (D6.5) lists every policy as
   `make_model · REG · policy_no`, appending "· policy ended" when expired. The
   selected car drives the dashboard below it; there is no portfolio card screen.
   Expired cars stay selectable for tracking, but the File button is blocked with a
   plain-words reason (D2.11/D6.8).
3. **Dashboard**: car + policy summary, Active/Finished tabs (finished shows paid /
   not paid / yet to pay), compact claim cards with a stage bar. Clicking a card opens
   tracking. "File a new claim" starts the cascade.
4. **Filing cascade — 5 steps** (D2.0–D2.3):
   - Step 1 confirms the known car/policy context.
   - Step 2: claim type (accident/theft/flood/glass), incident date (not future),
     free-text description.
   - Step 3 (D7.1): **location dropdown first** (cities derived from `GET
     /api/garages`), then a garage dropdown containing **only garages in that city**;
     changing city rebuilds it. Three declarations and a 6-option cause live here.
     The old reg-state → city mapping and sort are gone.
   - Step 4 (D7.2/D1.3): only the documents the claim type requires, each with a
     one-line explanation; theft has no estimate step and stores one `total` line.
   - Step 5: estimate rows (part, part type, amount) — hidden for theft.
   - **Theft routes around steps 3–4 (D7.4):** continuing from step 2 jumps straight
     to step 5, which carries the four theft documents, the three declarations, the
     IDV payout and the verification note. Steps 3–4 show as skipped; cause is set
     to `theft`; a policy-city garage is stored silently because the API requires a
     `garage_id`.
5. **Draft** persists per registration in `localStorage` (`claimdesk.draft.<reg>`)
   and is cleared on submit, on car switch and on customer switch (D2.2/D6.9).
6. **Confirmation + tracking**: status in plain words, payout estimate, "what happens
   next" roadmap, event timeline, and a prominent missing-documents panel. Theft
   claims additionally state **compulsorily** that the figure is an estimate and
   money is paid only after ops verify the FIR, both keys and the vehicle (D7.3);
   documented theft is triaged to `SENIOR_REVIEW` (R4). Tracking also shows
   **Checks by our team** — the three declarations with their ops-verified state
   (D7.5).

Session keys: `claimdesk.name`, `claimdesk.policy_no`. A stale pre-D6
`claimdesk.plate` key may linger in old browsers and is ignored.

### Ops app

Dense queue table (O1.1), defaulting to **waiting on ops**, oldest first, with
ownership/status/type/flags/search filters (O1.2–O1.5). Detail = header + two-column
body (O2.1): documents checklist, estimate table, guided status change with a
required note, policy/vehicle context, and the audit timeline (O2.3). A
**Declaration checks** panel (O2.5/D7.5) lets ops mark each of the three customer
statements Pending / Verified / Issue found with a note. Status changes are
validated by the backend, not just the UI. The UI is built and verified, but the
L2-specific panels are not (see §9).

### Backend and Level 2 engine

`POST /api/claims` validates the contract shape, inserts the claim and calls
`engine.triage()` **in the same transaction** (D5.1/D5.2). The response and the
stored row carry status, flags, `estimated_payable_inr`, `triage_reason`,
`missing_documents` and notification templates. Seed claims are pre-triaged fixtures
and are never reassessed (D5.3).

Engine rules, in order: **R1** policy inactive on incident date → REJECT_RECOMMENDED;
**R2** M-6 exclusion (alcohol, no valid licence, commercial use, mechanical
breakdown) → REJECT_RECOMMENDED; **R3** missing B1 docs → DOCS_PENDING; **R4** theft,
total loss or high value → SENIOR_REVIEW; **R5** duplicate suspected → MANUAL_REVIEW;
**R6** NCB at stake → CUSTOMER_CONFIRMATION_PENDING; **R7** payout ≤ ₹25,000 at a
network garage → FAST_TRACK_APPROVED; **R8** otherwise MANUAL_REVIEW. Payout maths
lives in `claim_assessments` JSON (per-line depreciation, deductible, IDV cap, zero-dep
reason, NCB stake). Full detail and rejected alternatives: `.plans/l2-engine-plan.md`.

SLA job (`POST /api/admin/run-sla` with a `now`): S1 reminder after 48h in
DOCS_PENDING, S2 auto-close after 15 days, S3 breach alert to ops after 48h in
review; each action is idempotent per status episode. Notification outbox rows are
written but nothing is actually sent.

## 7. API surface (all in `backend/main.py`)

| Method | Path | Purpose |
| ------ | ---- | ------- |
| GET | `/api/health` | liveness + row counts |
| POST | `/api/admin/reset` | restore exact seed data (contract) |
| GET | `/api/policies?reg_no=` | plate → policy + `active` today (contract; UI no longer uses it) |
| GET | `/api/customers?name=` | demo login: customer + all policies + all claims (D6.6) |
| GET | `/api/garages` | filing dropdown (city, network flag) |
| GET | `/api/claims` | all claims, newest first (ops queue) |
| GET | `/api/claims?reg_no=` | one vehicle's claims (API; UI groups the portfolio payload) |
| GET | `/api/claims/{claim_id}` | claim + policy + garage + lines + docs + flags + events + `next_statuses` + `assessment` + `notifications` |
| POST | `/api/claims` | file a claim (contract shape, `claim_id` optional, triaged on insert) |
| POST | `/api/admin/run-sla` | SLA job at a supplied `now` |
| POST | `/api/claims/{claim_id}/decision` | customer accepts/declines NCB trade-off (D5.13) |
| PATCH | `/api/claims/{claim_id}/checks` | ops verifies the three declarations: PENDING/VERIFIED/ISSUE + note (D7.5) |
| PATCH | `/api/claims/{claim_id}` | ops status change + required note + audit event (D4.3); optional `approved_amount_inr` (D4.6) |

Status transition map enforced by `PATCH` (D4.3): MANUAL_REVIEW →
APPROVED/REJECTED; SENIOR_REVIEW → APPROVED/REJECTED/MANUAL_REVIEW;
REJECT_RECOMMENDED → REJECTED (confirm)/MANUAL_REVIEW (override); DOCS_PENDING →
MANUAL_REVIEW; CUSTOMER_CONFIRMATION_PENDING → APPROVED/AUTO_CLOSED;
FAST_TRACK_APPROVED → SETTLED; APPROVED → SETTLED; SETTLED/REJECTED/AUTO_CLOSED
terminal.

## 8. Database in one screen

SQLite, single file `backend/claimdesk.db`, field names mirror the contract JSON.
**10 tables:** `policies`, `garages`, `claims`, `claim_lines`, `claim_documents`,
`claim_flags`, `claim_events`, `claim_assessments`, `notifications`, `claim_checks`.

- `policies` holds the vehicle flat (one car per policy) and `reg_no` is unique.
  There is **no customers table**: a person is every policy with the same normalised
  `holder_first_name` (D6.4/D6.7).
- `claims` flattens the three declarations to INTEGER 0/1 columns and stores the
  triage result (status, `estimated_payable_inr`, `triage_reason`, SLA counters).
  It has **no location column** — the filing location is UI-only and is not sent to
  the API.
- `claim_events` serves both the customer timeline and the ops audit trail (D3.3).
- `claim_assessments` (one JSON payload per claim) and `notifications` (outbox) are
  the L2 additions (D5.2/D5.10).
- `claim_checks` stores ops verification of the three declarations
  (PENDING / VERIFIED / ISSUE + note); a missing row means PENDING (D7.5).
- Customer-filed ids continue CL-XXXX from the DB max; judge-supplied ids are
  accepted as-is (D3.6).

Full columns: `docs/schema.md`.

## 9. Current state and what is not built

**Working and verified (browser + API):**

- Three servers; reset restores exact seed; data survives restart.
- Full L1 claim API and both UIs end-to-end (file → ops queue → status change →
  customer tracking).
- L2 engine: `check_practice.py` → **7/7**; SLA idempotency and transitions tested;
  settle inherits the engine estimate; NCB decision endpoint verified.
- Customer name login + car dropdown (D6): Neha (Baleno + Venue), Priyanka (Creta
  active + Swift expired), Rohit (single expired car), unknown-name error, session
  refresh, draft cleared on switch.
- D7 filing: location-first garages, per-type documents with hints, theft
  verification copy; verified in browser with no console errors. Theft skips
  steps 3–4 and lands on the payout screen carrying its documents and
  declarations (D7.4); a theft draft resumes there with checks intact.
- D7.5 declaration checks: ops sets each of the three declarations to Pending /
  Verified / Issue found with a note from the claim detail; the change is
  audit-logged and the customer tracking screen shows the latest state. ✔
  verified end-to-end (2 of 3 verified + one issue visible to Priyanka on
  CL-0101); engine and `check_practice.py` unchanged at 7/7.

**Not built yet (do not claim otherwise):**

- Ops L2 surfaces: O2.2 per-line maths panel, DF.1 SLA badge/filter, DF.3 NCB panel
  (D5.14). The API already returns `assessment` and the SLA data.
- Customer L2 surfaces: full new-status treatment and the NCB advisory panel with
  accept/decline wired to `POST /api/claims/{id}/decision` (D5.15).
- DF.2 outbox visibility in ops (deferred by decision).
- Level 3 agent (needs PO go-ahead; not started).

**Submission/admin items still outstanding:** `PRODUCT_NOTE.md` (deadline 11:30),
the public repo push (never squash/rebase/force-push), the decision log export, and
unedited OpenCode session logs.

## 10. Gotchas and invariants

- **Windows/PowerShell:** use temp `.py` files under
  `C:\Users\shank\AppData\Local\Temp\opencode\` instead of inline Python with quotes.
- **Seed claims have NULL** `estimated_payable_inr`/`triage_reason` and no flags —
  correct and deliberate (D5.3). Only newly filed claims are assessed.
- **Filter history by policy** before calling `engine.triage`; `db.create_claim`
  does this correctly.
- **B1 documents appear in two places:** `engine.REQUIRED_DOCUMENTS` (authority)
  and `DOCS_BY_TYPE` in `customer/app.js` (mirror). Change both together.
- Theft filing (D7.4) has its own declaration checkboxes (`#theft-decl-*`) on the
  payout screen; `readForm` switches between those and the step-3 `#decl-*` boxes
  by claim type. Keep the two in sync when editing filing.
- For theft, `cause` is forced to `theft` and a policy-city `garage_id` is stored
  silently (the API requires it even though no repair happens).
- Declaration checks are **layered on triage** (D7.5). The engine still applies R2
  from the customer's answers; do not make triage wait for `claim_checks` without
  a new decision and a re-run of `check_practice.py` (hidden claims likely test R2).
- `zero_dep_addon`, `network` and all booleans are INTEGER 0/1.
- Timestamps are IST strings with no timezone suffix. Keep that convention.
- Garage cities are derived from `/api/garages`; a city cannot be selected unless it
  has a garage, so step 3 always has a valid choice.
- The name login is **not authentication** (D6.2). Any first name exposes that
  person's policies. Demo only.
- `GET /api/policies?reg_no=` is still part of the contract — keep it working even
  though the UI stopped using it.
- Judges' hidden claims differ from the practice claims. Never hard-code anything to
  pass practice cases.
- Browser tools (OpenCode): refs expire after a document change — re-snapshot after
  filling; if a click fails with `DOM.getNodeForLocation`, use
  `document.querySelector(sel).click()` via `evaluate`.

## 11. Commit map (recent)

| Commit | What |
| ------ | ---- |
| `fd5bce3` | D7: location-led garages, per-type documents, theft verification |
| `918a52b` | Theft jumps straight to the payout screen |
| `9763a1f` | D6: name login + car dropdown, portfolio endpoint, 14 policies |
| `d14a21f` | L1 ship + L2 engine/API/outbox/SLA |
| `eada7d8` | Schema D3.x + seeding |
| `13cd470` | Previous HANDOFF |

`docs/.obsidian/` is intentionally uncommitted (local vault config).
