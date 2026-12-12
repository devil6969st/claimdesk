# ClaimDesk

Claims experience for car insurance: customer app, ops app, shared backend + SQLite.

## Ports

| Part          | Port |
| ------------- | ---- |
| Customer app  | 3000 |
| Ops app       | 3001 |
| Backend API   | 8000 |

## Run it (Windows)

```
cd claimdesk
pip install -r requirements.txt
start-all.bat
```

- Customer app: http://localhost:3000
- Ops app: http://localhost:3001
- Backend API: http://localhost:8000 (health check: http://localhost:8000/api/health)

## Docs

- `docs/HANDOFF.md` — **start here**: takeover guide, current state, invariants
- `docs/decisions.md` — every architectural decision and why (source of truth)
- `docs/customer-flow.md` / `docs/ops-flow.md` — the two product flows
- `docs/schema.md` — all 9 tables
- `docs/architecture.md` — topology, ports, directory layout
- `.plans/` — full decision records for the L2 engine and the D6 login/car selector

## Status

- [x] Phase 0: three servers running, frontends wired to backend via /api/health
- [x] Phase 1: backend claim API — policy lookup, garages, queue/detail, filing,
      ops status change with audit trail
- [x] Level 1: customer + ops UIs built; end-to-end loop verified (file in
      customer → claim appears in ops queue → ops changes status → customer sees it)
- [x] Level 2 API: triage engine (R1–R8, payout, flags), notifications outbox,
      `run-sla` job, customer NCB decision endpoint — `check_practice.py` 7/7
- [x] Customer login: name-only demo login → all policies/claims in one call →
      "Your car" dropdown → per-car dashboard (D6.x)
- [x] Filing polish: location-first garages, per-claim-type documents with hints,
      theft claims jump straight to the payout screen and are verified by ops
      before payment (D7.x)
- [x] Ops declaration checks: licence / alcohol / commercial verified per claim and
      shown to the customer on tracking (D7.5)
- [ ] Level 2 UI: ops maths/SLA/NCB panels and customer L2 status treatment
- [ ] Level 3: agent

## Demo logins

There is no password. Type a holder's first name on the customer app:

- **Neha** — two active cars (Baleno with claims, Venue with none)
- **Priyanka** — Creta (active) + Swift (expired)
- **Rohit** — one expired car (filing blocked, tracking available)
