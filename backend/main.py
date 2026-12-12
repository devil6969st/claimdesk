"""ClaimDesk backend — FastAPI app on port 8000.

Owns the SQLite database (the only process that touches it).
Endpoints so far: health, admin/reset (Level 1 done-criteria + API contract).
Claim endpoints arrive in the next increments.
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
    """Create the schema; seed from the kit JSON if the DB is empty."""
    db.init()


@app.get("/api/health")
def health() -> dict:
    """Liveness + DB state. Both frontends call this on load."""
    return {"status": "ok", "database": db.health()}


@app.post("/api/admin/reset")
def reset() -> dict:
    """Restore the database to exactly the seed data (API contract, Part C)."""
    db.reset()
    return {"status": "reset", "database": db.health()}
