"""SQLite plumbing for ClaimDesk — Phase 0 skeleton.

The database is a single file, backend/claimdesk.db. File-backed on purpose:
data must survive a restart (Level 1 requirement).
Schema is minimal for now; real claim fields arrive in later phases.
"""
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "claimdesk.db"

# Minimal placeholder schema. The real claims schema is a later-phase decision.
SCHEMA = """
CREATE TABLE IF NOT EXISTS claims (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT UNIQUE,
    status TEXT,
    created_at TEXT
);
"""


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init() -> None:
    """Create the database file and schema if they don't exist."""
    with connect() as conn:
        conn.executescript(SCHEMA)


def health() -> dict:
    """Report whether the DB file exists and how many claims rows it holds."""
    exists = DB_PATH.exists()
    count = 0
    if exists:
        with connect() as conn:
            count = conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0]
    return {"exists": exists, "claims_rows": count}
