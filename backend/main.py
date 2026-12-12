"""ClaimDesk backend — Phase 0 skeleton.

FastAPI app on port 8000. Owns the SQLite database (the only process that touches it).
No claim functionality yet — only a health endpoint proving the wiring works.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import db

app = FastAPI(title="ClaimDesk API")

# Frontends live on ports 3000 and 3001; the browser blocks cross-origin
# requests unless we explicitly allow them. See docs/decisions.md D0.6.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    """Create the SQLite database and its minimal schema on first run."""
    db.init()


@app.get("/api/health")
def health() -> dict:
    """Liveness + DB check. Both frontends call this on load (Phase 0 wiring proof)."""
    return {"status": "ok", "database": db.health()}
