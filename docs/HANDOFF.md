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
We are mid–Level 1. Full brief: `S:\ACKO\ACKO buildathon\1-Problem-Statement.pdf`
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
├── customer/              # skeleton only (index.html, app.js, style.css)
├── ops/                   # skeleton only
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
| `docs/decisions.md`        | Phase 0 architecture decisions D0.1–D0.7 with reasons |
| `docs/customer-flow.md`   | Customer app model: D1.x, D2.x (entry, cascade, tracking) |
| `docs/ops-flow.md`        | Ops app model: O1.x (queue), O2.x (detail), deferred DF.1–DF.3 |
| `docs/schema.md`           | Full database schema, all 7 tables, decisions D3.1–D3.6 |
| `docs/architecture.md`    | Topology, ports, directory layout (Phase 0 version) |

Every decision ID (D0.1 … D3.6, O1.x, DF.x) records what was chosen, the
alternatives rejected, and why. **Do not contradict them without the user's
explicit new decision** — if the user changes course, add a superseding decision
line to the relevant doc, never silently edit history.

## 5. Decisions in one paragraph each

**Customer app:** one HTML file, cascade of screens shown one at a time
(D2.0/D2.1). Entry = type the number plate, normalized for typos (D2.8/D2.9) →
dashboard: car+policy summary, Active/Finished claims tabs (finished shows paid /
not paid / yet to pay, D2.10), compact in-progress cards (stage progress bar,
click → full tracking screen), File-a-claim button. Expired policy blocks filing
at entry with plain-words reason (D2.11). Filing = 5 steps (car context → what
happened → car/garage + declarations + 6-option cause → documents → estimate),
progress bar, localStorage draft cleared on submit (D2.2/D2.3). Theft hides the
estimate step (D1.3); garage dropdown ordered by reg-state→city mapping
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

## 6. Current state (commit eada7d8)

**Working and verified:**
- All three servers run on their ports.
- Schema + seeding from vendored kit JSON (12 policies, 11 garages, 13 claims,
  36 lines, 39 docs, 26 events).
- `POST /api/admin/reset` restores exact seed data. ✔ verified
- Data survives a server restart (no reseed on non-empty DB). ✔ verified
- Both frontend skeletons reach the backend via `/api/health`. ✔ verified

**Not built yet (no code exists for any of these):**
- Backend API beyond health/reset (no claim list/detail/file/status endpoints).
- Customer UI beyond the skeleton — full design exists in docs/customer-flow.md.
- Ops UI beyond the skeleton — full design exists in docs/ops-flow.md.
- Level 2 engine (triage, payout calculator, notifications outbox, SLA job,
  `POST /api/claims` + `POST /api/admin/run-sla` contract endpoints).
- Level 3 agent (requires PO go-ahead; not started — do not start).

## 7. What comes next (in order)

1. **Backend claim endpoints** — at minimum: list claims for a reg (dashboard),
   claim detail (with lines/docs/flags/events), file a claim (customer app +
   judges' `POST /api/claims`), ops status change + note (audit event).
   **Open decision the user must make first:** what status a newly filed claim
   gets before the Level 2 triage engine exists (placeholder like MANUAL_REVIEW
   vs a RECEIVED status) — ask, don't assume.
2. **Customer UI** per docs/customer-flow.md → first Level 1 checkbox
   (file in customer app appears in ops queue).
3. **Ops UI** per docs/ops-flow.md → second checkbox (ops acts, customer sees).
4. **README** 3-command run + architecture diagram + API docs → third checkbox.
5. Then Level 2: read the rules PDF Part A/B with user permission, decide the
   engine's module layout with the user, implement, run
   `python backend/data/check_practice.py http://localhost:8000` → target 7/7.
6. Then the deferred ops items DF.1–DF.3, then Level 3 (only after PO go-ahead).

## 8. Gotchas

- Windows machine (paths, .bat). PowerShell quoting mangles inline Python —
  write a temp .py file under `C:\Users\shank\AppData\Local\Temp\opencode\` and
  run it instead.
- The SQLite `claims.estimated_payable_inr` / `triage_reason` / `claim_flags`
  are NULL/empty on seed claims — that's correct; seed JSON has no triage
  output. Only Level 2 fills them for new claims.
- `zero_dep_addon` / `network` / booleans are stored as INTEGER 0/1.
- Timestamps are IST strings with no timezone suffix — keep that convention.
- The judges' hidden claims differ from practice claims; nothing may be
  hard-coded to pass practice cases.
- Budget: $20 LLM credit total for the day (OpenCode + any app LLM calls in L3).
