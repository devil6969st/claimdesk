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
- [ ] Level 1: file/track claims, ops queue, real schema, seed data
- [ ] Level 2: triage engine, payout calculator, notifications, SLA
- [ ] Level 3: agent
