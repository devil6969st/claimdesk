# Ops app design — ClaimDesk (decided 2026-12-12)

Source of truth for the ops app. Requirements extracted from the problem statement
(brief 3.2 + Level 2 playbook obligations that land on ops).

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
