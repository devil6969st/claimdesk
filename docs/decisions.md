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

---

## Phase 1 — Backend claim API (2026-12-12)

### D4.1 — Claim API surface: seven endpoints, one backend
- **Chosen:** `GET /api/policies?reg_no=`, `GET /api/garages`, `GET /api/claims?reg_no=`
  (customer dashboard when scoped, ops queue when not), `GET /api/claims/{id}`
  (claim + lines + documents + flags + events + policy + garage + next statuses),
  `POST /api/claims`, `PATCH /api/claims/{id}`, plus the existing health/reset.
- **Alternatives considered:** only the three contract endpoints (a second API pass
  would be needed for the customer dashboard and ops detail); server-side queue
  filtering/pagination from day one (more code before the loop works).
- **Reason:** these cover entry, dashboard, queue, detail, filing and ops action —
  everything Level 1 needs — while keeping filters client-side until the queue's
  shape is proven. All SQL stays in `db.py`, all HTTP in `main.py`.
- **Decided by:** user (approved agent recommendation).

### D4.2 — Customer-filed claims get the MANUAL_REVIEW placeholder until L2
- **Chosen:** a claim filed through `POST /api/claims` is stored with
  `status = MANUAL_REVIEW` and `status_updated_at = reported_at`. No triage output
  is computed (flags empty, estimated payout NULL, no notifications).
- **Alternatives considered:** a new RECEIVED status (invented vocabulary that
  ownership, transitions and the UI would have to special-case, then remove at L2);
  partial triage from required-documents alone (starts L2 logic early and risks a
  half-correct engine).
- **Reason:** the customer-to-ops loop must work before automation exists. MANUAL_REVIEW
  is an existing status, counts as waiting-on-ops (O1.2), so a filed claim appears in
  the ops queue's default view immediately. When L2 lands, the triage engine computes
  and overwrites the status; the placeholder then exists only for claims the engine
  has not seen. `status_updated_at = reported_at` because that is the moment the
  status was set, and it keeps the record internally consistent.
- **Decided by:** user ("get the whole thing working; a claim from the user must show
  up in ops").
- **Superseded in practice by D5.1:** filing now calls the engine in the same
  transaction, so a new claim carries its triaged status immediately. The
  MANUAL_REVIEW placeholder remains only as the pre-triage insert value.

### D4.3 — Backend owns valid status transitions; note mandatory
- **Chosen:** `PATCH /api/claims/{id}` requires a non-empty note and rejects any
  transition not in this map: MANUAL_REVIEW → APPROVED/REJECTED; SENIOR_REVIEW →
  APPROVED/REJECTED/MANUAL_REVIEW; REJECT_RECOMMENDED → REJECTED (confirm)/
  MANUAL_REVIEW (override); DOCS_PENDING → MANUAL_REVIEW;
  CUSTOMER_CONFIRMATION_PENDING → APPROVED/AUTO_CLOSED; FAST_TRACK_APPROVED →
  SETTLED; APPROVED → SETTLED; SETTLED/REJECTED/AUTO_CLOSED terminal. Every accepted
  change writes an OPS STATUS_CHANGED audit event with from/to and the note.
- **Alternatives considered:** accept any status with a note (defers O2.3's
  "never offers nonsense" to the UI); block only re-opens of terminal claims.
- **Reason:** O2.3 requires the backend to validate too — a bad client, script or
  future agent must not be able to skip the playbook. The map is the smallest one
  that expresses the ops flow and is the source for the UI dropdown's `next_statuses`.
- **Decided by:** user (approved agent recommendation).

### D4.4 — One filing endpoint, optional claim_id
- **Chosen:** `POST /api/claims` accepts the practice-claim shape. With `claim_id`
  absent it generates the next CL-XXXX from the DB max (D3.6); with it present the
  id is used as-is (judges' PC-x). Duplicate ids get 409. Response always carries the
  contract fields `claim_id, status, flags, estimated_payable_inr,
  missing_documents, notifications`.
- **Alternatives considered:** a separate `/api/customer/claims` (two near-identical
  write paths to keep in sync); client-generated ids (collision risk, breaks the
  sequence).
- **Reason:** the customer app and the judges need exactly one validated write path;
  L2's engine attaches to it without changing the contract.
- **Decided by:** user (approved agent recommendation).

### D4.5 — Reg-only identification retained; brief wording recorded as an assumption
- **Chosen:** the entry screen still takes only the vehicle registration number
  (D2.8). The brief's "identify the policy (policy number plus vehicle registration)"
  is treated as satisfied because the policy belongs to the vehicle and reg_no is
  unique per policy in the data; the policy number is shown back on the dashboard.
- **Alternatives considered:** an optional policy-number confirmation field (extra
  step for no lookup value); requiring both fields (literal brief match, worse flow).
- **Reason:** one field is the product bet in D2.8; the mapping is 1:1 in the
  synthetic data, so nothing is lost. This is an assumption to state in
  PRODUCT_NOTE.md and the decision log, not a silent deviation.
- **Decided by:** user (approved agent recommendation).
- **Superseded for the UI by D6.1:** the customer app identifies a person by name.
  This decision survives only as the `GET /api/policies?reg_no=` contract lookup.

### D4.6 — Ops records the settled amount at L1; checklist is read-only on detail
- **Chosen:** `PATCH /api/claims/{id}` accepts an optional `approved_amount_inr`.
  Moving to SETTLED requires an amount: the provided value, or the stored
  `estimated_payable_inr` when L2 has computed one. The ops UI shows an amount field
  only for SETTLED and pre-fills it with gross estimate − ₹1,000, capped at IDV, so
  the human can edit the actual figure. `GET /api/claims/{id}` also returns
  `missing_documents` from the B1 per-type checklist (read-only; it does not drive
  status, flags or payout — that remains L2).
- **Alternatives considered:** leave `approved_amount_inr` NULL until L2 (a settled
  claim then shows "Settled" with no paid amount anywhere in the product); have ops
  type free text (not machine-usable); compute settlement in the backend now (starts
  the L2 engine early and contradicts D4.2).
- **Reason:** a settled claim must tell the customer what was paid, and someone has
  to enter that number before the engine exists. Keeping the field optional on
  APPROVED and required only on SETTLED preserves the L2 path: once the engine
  fills `estimated_payable_inr`, settlement can omit the amount and inherit it.
- **Decided by:** agent, stated in the UI copy and here; user can override.

## Level 2 — triage engine, outbox, SLA job (2026-12-12)

Full record with alternatives, reasoning and rejected options:
`.plans/l2-engine-plan.md`. Summary of the decisions implemented here:

- **D5.1 ENGINE HOME** — a pure `backend/engine.py` module; `db.create_claim`
  calls `engine.triage()` inside the insert transaction. Rejected: rules inline in
  `db.py`; a separate service.
- **D5.2 MATHS STORED** — one JSON row per claim in `claim_assessments`, holding
  per-line depreciation, deductible, IDV cap, zero-dep reason, NCB stake and the
  rule chain. Rejected: extra columns on `claim_lines`; recomputing on read
  (contradicts D3.4).
- **D5.3 SEED CLAIMS UNTOUCHED** — the 13 seeded claims are pre-triaged
  fixtures; the engine assesses only newly filed claims. Rejected: backfilling
  flags/payout (contradicts stored statuses); re-triaging seed data.
- **D5.4 TWO EVENTS** — `ENGINE` `STATUS_CHANGED` (placeholder → computed) plus
  `ENGINE` `TRIAGED` with the reason line.
- **D5.5 ROUNDING** — line payables stay exact; the final payout is rounded
  half-up once, after the deductible and IDV clamp.
- **D5.6 UNKNOWN PART TYPE** — 0% depreciation (like glass/labour), never a
  400. Rejected: treat as metal.
- **D5.7 DUPLICATE WINDOW** — another non-REJECTED/non-AUTO_CLOSED claim on the
  same policy within 3 days inclusive.
- **D5.8 RULE FLAGS** — B2 flags computed independently; only the winning
  rule's flag is appended (inactive + exclusion ⇒ POLICY_INACTIVE only).
- **D5.9 SLA BREACH** — reported once per status episode via a `SLA_BREACH`
  event at/after the current `status_updated_at`.
- **D5.10 OUTBOX** — B4 templates from the engine plus REJECTED (on a confirmed
  rejection) and SETTLED from ops. No message for REJECT_RECOMMENDED.
- **D5.11 DOCS COUNTERS** — leaving DOCS_PENDING resets `reminders_sent` and
  `last_reminder_at`.
- **D5.12 API-COMPLETE CUT** — engine/API/docs/tests now; ops O2.2/DF.1/DF.3 and
  the customer L2 surfaces next session (D5.14/D5.15).
- **D5.13 CUSTOMER DECISION** — `POST /api/claims/{id}/decision`
  (`accept` → APPROVED, `decline` → AUTO_CLOSED), valid only from
  CUSTOMER_CONFIRMATION_PENDING.

Spec-fixed behaviour (Payout is computed for every claim, even DOCS_PENDING;
theft = IDV − ₹1,000; R1–R8 order; depreciation table; B1 docs) is implemented
exactly as written in the rules PDF and verified by `check_practice.py` 7/7.

## Customer login + car selector (D6.x, 2026-12-12)

Full record: `.plans/name-login-plan.md`. Supersedes D2.4/D2.8/D2.9.

- **D6.1 NAME LOGIN** — the customer types a first name; the plate screen is
  removed from the app. `GET /api/policies?reg_no=` stays in the API unused.
- **D6.2 DEMO LABEL** — no password/token/customer table; the UI says "Demo
  login — no password". The name is a lookup key, not auth.
- **D6.3 SESSION** — `claimdesk.name` + `claimdesk.policy_no` in localStorage;
  "Switch customer" clears both.
- **D6.4 ONE NAME = ONE PERSON** — case/space-insensitive match; documented as a
  demo limitation.
- **D6.5 DROPDOWN, NOT CARDS** — login lands on one screen: header "Your car"
  `<select>` + the selected car's existing dashboard. The policy-card portfolio
  was considered and dropped.
- **D6.6 PORTFOLIO ENDPOINT** — `GET /api/customers?name=` returns customer,
  today, policies (`{policy, active}`) and claims, ordered active first then
  policy number; 404 for an unknown name.
- **D6.7 TWO SEED POLICIES** — MP-1013 (Neha, Hyundai Venue, active) and MP-1014
  (Priyanka, Maruti Swift, expired), no claims, so 14 policies total. These are
  ClaimDesk additions to the vendored kit data.
- **D6.8 EXPIRED VISIBLE** — expired cars are listed with "policy ended" and
  remain selectable for tracking; filing stays blocked (D2.11).
- **D6.9 DRAFT ON SWITCH** — changing car or customer clears the in-progress
  filing draft.
- **D6.10 REUSE** — dashboard, filing cascade, tracking and expired block are
  reused per selected car; only login, header dropdown and switch-customer are
  new UI.

## Location-led garages, contextual docs, theft verification (D7.x, 2026-12-12)

- **D7.1 LOCATION FIRST** — supersedes D1.2. Step 3 asks the customer's city in a
  dropdown (cities derived from garages); the garage dropdown lists only that
  city. The reg-state mapping and city-first sort are removed. Draft stores
  `location`; the default is the policy's city when it has garages.
- **D7.2 CONTEXTUAL DOCUMENTS** — only the B1 documents for the chosen claim type
  are shown (accident: RC/licence/estimate/photos; theft: RC/licence/FIR/both
  keys; flood & glass: RC/photos/estimate), each with a one-line explanation.
  The licence hint names who was driving at the time (and "when the car was
  taken" for theft). Changing type re-renders and prunes selections.
- **D7.3 THEFT VERIFIED BEFORE PAYOUT** — theft already goes to SENIOR_REVIEW via
  R4; the customer UI now says compulsorily that the figure is an estimate and
  money is paid only after ops check the FIR, both keys and the vehicle. Shown in
  the filing note, the done screen and the tracking screen.
- **D7.4 THEFT ROUTES STRAIGHT TO THE PAYOUT SCREEN** — choosing Theft and
  continuing from step 2 jumps to step 5 instead of walking through garage and
  documents. The four theft documents and the three declarations move onto that
  screen; steps 3–4 are shown as skipped. A policy-city garage is stored silently
  because the API/schema require `garage_id`, and Cause is set to `theft`. Chosen
  by the user after reporting that theft was not being sent directly to the final
  screen.
- **D7.5 OPS VERIFIES THE THREE DECLARATIONS** — licence, alcohol and commercial
  use are recorded per claim in `claim_checks` as PENDING / VERIFIED / ISSUE with
  an optional note. Ops sets them from a new panel on the claim detail
  (`PATCH /api/claims/{id}/checks`), every change writes a
  `DECLARATION_CHECKED` audit event, and the customer sees the latest state on
  the tracking screen. Deliberately layered on top of triage: the engine's R2
  still reads the customer's declared answers, so the 7/7 practice score and
  hidden-claim behaviour are unchanged. A missing row means PENDING (seed claims
  start there). If ops finds an issue, they reject through the existing status
  flow.
