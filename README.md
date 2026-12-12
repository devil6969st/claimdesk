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
pip install fastapi uvicorn
start-all.bat
```

- Customer app: http://localhost:3000
- Ops app: http://localhost:3001
- Backend API: http://localhost:8000 (health check: http://localhost:8000/api/health)

## Docs

- `docs/decisions.md` — every architectural decision and why (source of truth)
- `docs/architecture.md` — topology, ports, directory layout

## Status

- [x] Phase 0: three servers running, frontends wired to backend via /api/health
- [x] Phase 1: backend claim API — policy lookup, garages, queue/detail, filing,
      ops status change with audit trail (filed claims appear as MANUAL_REVIEW
      until the Level 2 engine exists)
- [x] Level 1: customer + ops UIs built; end-to-end loop verified (file in
      customer → claim appears in ops queue → ops changes status → customer sees it)
- [x] Level 2 API: triage engine (R1–R8, payout, flags), notifications outbox,
      `run-sla` job, customer NCB decision endpoint — `check_practice.py` 7/7
- [ ] Level 2 UI: ops maths/SLA/NCB panels and customer L2 status treatment
- [ ] Level 3: agent
