# Ops app design — ClaimDesk (decided 2026-12-12)

Source of truth for the ops app. Requirements extracted from the problem statement
(brief 3.2 + Level 2 playbook obligations that land on ops).

**Build status (2026-12-12):** the queue, filters, detail, guided status actions and
audit trail are built and verified. DF.1–DF.3 (L2-specific panels) are still open;
the API already returns the data they need.

## Requirements (from the brief)
1. **Claims queue:** every claim, with filters and sorting an ops person needs.
2. **Claim detail:** policy, vehicle, documents, estimate, history — plus ops can
   change the status and add a note; every change audit-logged.
3. **Engine visibility:** on every claim, ops sees what the engine decided and why.
4. **Rejections need a human:** REJECT_RECOMMENDED is never auto-messaged; ops confirms.
5. **NCB advisory:** CUSTOMER_CONFIRMATION_PENDING — the customer decides; ops sees it.
6. **SLA breaches:** >48h in review = breach alert to the ops lead; visible here.
7. **Ops is the status-change actor:** approve, settle, confirm rejection, note.

Not in scope: login/roles, analytics dashboard, file uploads.

## Decision index

### Queue (O1.x)
- **O1.1 Dense table**, one compact row per claim: ID, vehicle/reg, type, filed
  date, stage, flags, payout, SLA state. Volume worker's tool — 15+ rows per screen.
- **O1.2 The queue's primary axis is OWNERSHIP — "whose court is the ball in":**
  - *Waiting on ops:* MANUAL_REVIEW, SENIOR_REVIEW, REJECT_RECOMMENDED
  - *Waiting on customer:* DOCS_PENDING, CUSTOMER_CONFIRMATION_PENDING
  - *No action needed:* FAST_TRACK_APPROVED, APPROVED, SETTLED, REJECTED, AUTO_CLOSED
- **O1.3 Default view = claims waiting on ops.** Customer-side claims exist behind
  a toggle, not in ops's face.
- **O1.4 Sort = oldest first**, so the backlog clears before new arrivals.
- **O1.5 Filters:** ownership toggle + status (multi-select) + claim type + flags
  + free-text search on claim ID / reg / policy.

### Claim detail (O2.x)
- **O2.1 Header + two-column body** (stacked on mobile): header = claim ID, type,
  stage, flags, payout + the engine's why-line. Left column = the work: documents
  checklist, estimate table, status-change + note controls. Right column =
  context: policy, vehicle, timeline/audit trail.
- **O2.2 Engine reasoning:** always-visible summary line ("R7: payout ₹6,750 ≤
  ₹25,000, network garage → fast track") + expandable "show the maths": per-line
  depreciation, zero-dep applied or not and why, deductible, IDV cap, and each
  flag's trigger reason.
- **O2.3 Status change:** guided dropdown of valid next statuses only (e.g.
  MANUAL_REVIEW → APPROVED / REJECTED, never → DOCS_PENDING) + a **required**
  note; every change writes an audit event. Backend validates transitions too;
  the UI just never offers nonsense.
- **O2.4 REJECT_RECOMMENDED gets a dedicated choice:** 'Confirm rejection'
  (→ REJECTED, customer finally notified — the only path where the customer is
  told) or 'Override — send to manual review' when ops disagrees with the engine.
  Rejection is an explicit human decision with a paper trail (playbook B4).
- **O2.5 Declaration checks:** the three customer declarations (driving licence,
  alcohol/drugs, commercial use) get a panel on the detail: each row is Pending /
  Verified / Issue found plus an optional note. Saving writes an audit event and
  updates what the customer sees. This is layered on top of triage — it does not
  change the engine's decision (D7.5).

## Explicitly deferred — decide before/at Level 2, not needed for minimum working ops app
- **DF.1 SLA breach surfacing** in the ops UI (queue badge/filter vs dedicated panel).
  The SLA job itself is built (D5.x); only the UI treatment is open.
- **DF.2 Notification outbox visibility** in the ops UI (per-claim section vs page).
- **DF.3 NCB advisory treatment** in the ops UI (special panel vs plain status).
