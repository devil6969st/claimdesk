# L2 Triage Engine — Decision Record

Status: approved by user 2026-12-12. Build cut: API-complete (~1 hour).
Source of truth for the Level 2 increment. Supersedes nothing; complements
`docs/decisions.md` (D5.x entries belong there once this is stable).

## 1. Project definition

**What it is:** the deterministic Level 2 layer of ClaimDesk — a pure-Python triage
engine that assesses every newly filed claim, a notification outbox, an on-demand
SLA job, a customer NCB decision endpoint, and the API fields the judges compare.

**What it is not:** not an LLM/agent (L3), not a background scheduler, not real
email/SMS, and (this session) not the ops/customer UI rebuild.

## 2. Decision log

### D5.1 — Engine is a pure `backend/engine.py` module, called inside the insert transaction
- **Chosen:** rule functions live in `engine.py`; `db.create_claim` calls
  `engine.triage(...)` in the same SQLite transaction as the insert.
- **Rejected:** inline in `db.py` (rules+SQL blob, untestable without a DB);
  separate service (extra port/failure mode, zero scoring value).
- **Source:** USER CHOICE.

### D5.2 — Assessment maths stored as one JSON row per claim
- **Chosen:** new `claim_assessments(claim_id PK, payload TEXT)` table holding the
  full breakdown: per-line depreciation and payable, gross, deductible, IDV cap,
  zero-dep reason, NCB stake, rules evaluated.
- **Rejected:** new columns on `claim_lines` (ALTER migration, one column per future
  detail); recompute on read (old claims silently change, contradicts D3.4).
- **Source:** USER CHOICE.

### D5.3 — Seed claims are untouched fixtures
- **Chosen:** engine output applies only to claims posted after reset. The 13 seeded
  claims keep their statuses, no flags, no computed payout.
- **Rejected:** backfill flags/payout with frozen statuses (contradicts stored
  status, e.g. CL-0105 is REJECTED but a fresh assessment says DOCS_PENDING);
  full re-triage (destroys curated seed scenarios).
- **Source:** USER CHOICE.

### D5.4 — Triage writes two events
- **Chosen:** an `ENGINE` `STATUS_CHANGED` (MANUAL_REVIEW placeholder → computed
  status) and an `ENGINE` `TRIAGED` event whose note is the reason line.
- **Rejected:** status event only (automation not in audit trail); TRIAGED only
  (from→to not explicit).
- **Source:** USER CHOICE.

### D5.5 — Round only the final payout
- **Chosen:** keep exact fractional line payables, sum, subtract ₹1,000, clamp
  0…IDV, then round half-up to the rupee.
- **Rejected:** per-line rounding (drifts from literal spec); banker's rounding
  (0.5 surprises).
- **Source:** USER CHOICE.

### D5.6 — Unknown part_type depreciates at 0%
- **Chosen:** unrecognised part types behave like glass/labour; noted in the
  assessment payload.
- **Rejected:** treat as metal (wrong for unknown materials); 400 (hidden test failure).
- **Source:** USER CHOICE.

### D5.7 — DUPLICATE_SUSPECTED window is inclusive
- **Chosen:** another non-REJECTED/non-AUTO_CLOSED claim on the same policy with
  |incident date difference| ≤ 3 days.
- **Rejected:** strictly < 3 days.
- **Source:** USER CHOICE.

### D5.8 — Only the winning rule's flag
- **Chosen:** B2 flags computed independently; rule flags stop at first match
  (inactive + exclusion ⇒ POLICY_INACTIVE only). R6 adds NCB_ADVISORY only when
  it decides.
- **Rejected:** both rule flags; evaluate R2 anyway.
- **Source:** USER CHOICE. PC-6 still yields exactly `["EXCLUSION"]`.

### D5.9 — SLA_BREACH once per status episode
- **Chosen:** dedupe by an existing `SLA_BREACH` event at or after the current
  `status_updated_at`; a status change starts a new episode.
- **Rejected:** every run (hourly spam); once per claim lifetime.
- **Source:** USER CHOICE.

### D5.10 — Outbox messages: B4 + REJECTED + SETTLED
- **Chosen:** engine emits ACK, DOCS_MISSING, APPROVED, NCB_ADVISORY exactly as B4;
  ops PATCH adds REJECTED on confirming a rejection and SETTLED on settlement.
  No message for APPROVED-by-ops or back-to-review.
- **Rejected:** strictly B4 (no word when rejection confirmed or money paid);
  message per change (noise).
- **Source:** USER CHOICE.

### D5.11 — Leaving DOCS_PENDING resets reminder counters
- **Chosen:** `reminders_sent = 0`, `last_reminder_at = NULL` whenever status
  leaves DOCS_PENDING.
- **Rejected:** lifetime counter (bounced claim auto-closes unfairly).
- **Source:** USER CHOICE.

### D5.12 — API-complete cut for this session
- **Chosen:** in ~1 hour: engine, tables, POST integration, run-sla, settlement
  inherit, decision endpoint, docs, tests. Ops/customer UI passes deferred.
- **Rejected:** product-first cut (leaves the decision endpoint out); attempt
  everything (thin verification).
- **Source:** USER CHOICE after a flagged conflict (decision endpoint vs 1-hour budget).

### D5.13 — Customer decision endpoint
- **Chosen:** `POST /api/claims/{id}/decision` with `{decision: "accept"|"decline"}`.
  Only valid from CUSTOMER_CONFIRMATION_PENDING; accept → APPROVED, decline →
  AUTO_CLOSED; actor CUSTOMER, note "Customer accepted/declined the NCB
  trade-off"; 409 otherwise; returns the same detail shape as PATCH.
- **Rejected:** accept → SETTLED (skips ops money checkpoint); decline-only.
- **Source:** USER CHOICE.

### D5.14 — Ops UI scope for the next session
- **Chosen:** O2.2 maths + DF.3 NCB panel + DF.1 SLA badge/filter; DF.2 outbox
  panel deferred.
- **Source:** USER CHOICE.

### D5.15 — Customer UI scope for the next session
- **Chosen:** full treatment — status copy/roadmap, payout estimate, post-submit
  real status, NCB advisory panel.
- **Source:** USER CHOICE.

### Spec-fixed behaviour (DERIVED)
- Payout computed for every claim, even DOCS_PENDING; R1/R2 override it to 0.
- Rule order R1 inactive → R2 exclusion → R3 missing docs → R4 theft/total-loss/
  high-value → R5 early/late/duplicate → R6 NCB → R7 ≤₹25k+network → R8 manual.
- Theft payout = IDV − ₹1,000, regardless of estimate.
- Depreciation: plastic/rubber 50%, fibreglass 30%, glass 0%, paint 25%, labour 0%,
  metal by full-month age (≤6: 0%, 7–12: 5%, 13–24: 10%, 25–36: 15%, 37–48: 25%,
  49–60: 35%, >60: 40%).
- Zero-dep suppresses depreciation only for the first 2 approved claims
  (FAST_TRACK_APPROVED/APPROVED/SETTLED) in the policy year.
- NCB at stake = percent × base OD premium; R6 when payout < stake.
  HIGH_VALUE > ₹1,00,000; TOTAL_LOSS gross > 75% IDV; R7 payout ≤ ₹25,000 and
  network garage.
- ACK on every claim; no notification for REJECT_RECOMMENDED.

### Agent defaults (AGENT DEFAULT — no objection recorded)
- Engine runs in the insert transaction; a failed assessment leaves no claim.
- `notifications` stays a list of template-code strings in emission order.
- Timestamps IST, no suffix; `status_updated_at` = `reported_at` at triage.
- HIGH_VALUE / TOTAL_LOSS use the pre-coverage computed estimate, so flags are
  computed before R1/R2 zero the payout.
- R6 requires `ncb_percent > 0`.
- `run-sla` requires a valid `now`; one action per claim per run; actions sorted
  by claim_id.
- S2 closes on `reminders_sent >= 3` and ≥15 days since the status change; S1
  needs ≥72h since last reminder (or status change); S3 needs >48h.
- Decision and other endpoints are unauthenticated like the rest of the demo;
  claim id is the only identifier.
- The UIs get label-only handling for the five new statuses if a label is missing
  (no panels, no maths); anything more waits for the next session.

## 3. Architecture

```
POST /api/claims ──► db.create_claim (one transaction)
                         ├─ insert claim/lines/docs + placeholder status
                         ├─ engine.triage(claim, policy, garage, history)
                         │      ├─ payout maths (depreciation, deductible, cap)
                         │      ├─ B2 flags + winning rule flag
                         │      ├─ R1…R8 → status + reason
                         │      └─ notifications to emit
                         ├─ update status / estimated_payable_inr / triage_reason
                         ├─ insert claim_flags, claim_assessments
                         ├─ insert notifications (outbox)
                         └─ events: STATUS_CHANGED + TRIAGED (ENGINE)

POST /api/admin/run-sla ──► db.run_sla(now) ──► engine.sla_decision(...)
                               ├─ REMINDER_SENT  → counter + event + outbox
                               ├─ AUTO_CLOSED    → status + event + outbox
                               └─ SLA_BREACH     → event + OPS outbox (deduped)

PATCH /api/claims/{id}         → transition map + note (+ inherit payout on SETTLED)
POST /api/claims/{id}/decision → CUSTOMER_CONFIRMATION_PENDING only
```

Schema additions (additive):
- `claim_assessments(claim_id TEXT PK REFERENCES claims, payload TEXT NOT NULL)`
- `notifications(id INTEGER PK AUTOINCREMENT, claim_id TEXT, created_at TEXT,
  recipient TEXT, template TEXT, body TEXT)`

Response contracts:
- `POST /api/claims` → `{claim_id, status, flags[], estimated_payable_inr,
  missing_documents[], notifications[]}` (codes, emission order).
- `GET /api/claims/{id}` → current payload + `assessment` (object|null) +
  `notifications` (rows).
- `POST /api/admin/run-sla` → `{actions:[{claim_id, action}]}`.
- `POST /api/claims/{id}/decision` → same detail shape as PATCH.

Assessment payload shape:
```json
{
  "rules": [{"id": "R1", "matched": false, "detail": "..."}],
  "lines": [{"item": "...", "part_type": "plastic", "amount_inr": 7000,
             "depreciation_percent": 50, "payable_inr": 3500.0}],
  "gross_estimate_inr": 12000,
  "total_depreciation_inr": 4250.0,
  "deductible_inr": 1000,
  "payout_before_cap_inr": 6750.0,
  "idv_inr": 380000,
  "idv_cap_applied": false,
  "theft": false,
  "zero_dep": {"addon": false, "approved_claims_this_year": 0,
               "applied": false, "exhausted": false},
  "ncb": {"percent": 50, "base_od_premium_inr": 8000, "at_stake_inr": 4000},
  "car_age_months": 89,
  "notes": []
}
```

## 4. Build plan (~55 min)

| Step | Time | Exit criterion |
|---|---|---|
| `engine.py`: months, depreciation, payout, flags, R1–R8, reason, SLA helper | 15 min | pure functions; hand-checked against PC-1…PC-7 |
| `db.py`: tables, triage integration, detail fields, counters, run_sla, decide | 15 min | claims carry assessment/flags/payout/notifications |
| `main.py`: run-sla + decision endpoints, settlement inherit, response fields | 5 min | app boots, contracts answer |
| `check_practice.py` → 7/7 | 10 min | exact match on all 5 fields × 7 |
| SLA + decision + settle edge checks, UI label smoke | 5 min | each path verified once |
| Docs (D5.x, schema, HANDOFF, README) + report | 5 min | record matches code |

## 5. Verification checklist
- Reset → `check_practice.py` reports 7/7.
- PC-1 6750; PC-2 11850 + `["REPAIR_ESTIMATE"]`; PC-3 9000 + LATE_INTIMATION;
  PC-4 34500; PC-5 399000 + HIGH_VALUE; PC-6 0 + EXCLUSION; PC-7 3300 + NCB_ADVISORY.
- DOCS_PENDING: 3 reminders at 72h intervals, then AUTO_CLOSED at 15 days;
  MANUAL_REVIEW breach at >48h fires once only.
- Decision: accept → APPROVED; decline → AUTO_CLOSED; wrong status → 409.
- FAST_TRACK_APPROVED → SETTLED without an amount inherits the estimate.
- `py_compile` passes; both UIs load a triaged claim without console errors.

## 6. Honest limitations
- UIs don't yet show maths, SLA badges, the NCB panel or decision buttons.
- Seed claims have no assessment, so settling one still needs a typed amount.
- No scheduler: SLA only advances when `run-sla` is called.
- Outbox is a table; nothing is sent.
- Decision endpoint has no authentication (demo trust model).

## 7. Out of scope / later
- Ops O2.2 maths, DF.1 SLA badge/filter, DF.3 NCB panel, DF.2 outbox panel.
- Customer full status treatment + NCB panel.
- Background SLA scheduling, real notifications, L3.

## 8. Left for build time (each with a default)
- Exact reason wording → `"R7: payout ₹6,750 ≤ ₹25,000 and the garage is in
  network → FAST_TRACK_APPROVED"`.
- Assessment JSON field names → as above; no external consumer yet.
- Unknown `claim_type`/cause already 400 at the API layer.
- Decision body validation → 400 on anything but accept/decline (case-insensitive).

## 9. Chronology
1. Read Part B/C + practice claims/expected; hand-derived all 7 cases.
2. Round 1: engine home, assessment storage, seed claims, triage events — 4 recommended.
3. Round 2: rounding, unknown part type, duplicate boundary, rule flags — 4 recommended.
4. Round 3: breach dedupe, ops messages, docs counter reset — 3 recommended.
5. Round 4: ops scope, customer scope, NCB action, time budget.
6. Conflict flagged: decision endpoint vs under-1-hour; resolved to API-complete
   cut, endpoint kept with accept→APPROVED / decline→AUTO_CLOSED.
