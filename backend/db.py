"""SQLite plumbing for ClaimDesk.

Schema per docs/schema.md (decisions D3.1-D3.6). Seeded from the kit's JSON
files on first run only - data must survive a restart, so startup never
reseeds. POST /api/admin/reset restores exactly the seed data.
"""
import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "claimdesk.db"
DATA_DIR = Path(__file__).parent / "data"

SCHEMA = """
CREATE TABLE IF NOT EXISTS policies (
    policy_no              TEXT PRIMARY KEY,
    holder_first_name      TEXT NOT NULL,
    city                   TEXT NOT NULL,
    make_model             TEXT NOT NULL,
    reg_no                 TEXT NOT NULL UNIQUE,
    first_registration_date TEXT NOT NULL,
    idv_inr                INTEGER NOT NULL,
    start_date             TEXT NOT NULL,
    end_date               TEXT NOT NULL,
    zero_dep_addon         INTEGER NOT NULL DEFAULT 0,
    ncb_percent            INTEGER NOT NULL DEFAULT 0,
    base_od_premium_inr    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS garages (
    garage_id  TEXT PRIMARY KEY,
    name       TEXT NOT NULL,
    city       TEXT NOT NULL,
    network    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS claims (
    claim_id                TEXT PRIMARY KEY,
    policy_no               TEXT NOT NULL REFERENCES policies(policy_no),
    claim_type              TEXT NOT NULL,
    incident_date           TEXT NOT NULL,
    reported_at             TEXT NOT NULL,
    garage_id               TEXT NOT NULL REFERENCES garages(garage_id),
    description             TEXT NOT NULL DEFAULT '',
    driver_had_valid_licence INTEGER NOT NULL DEFAULT 1,
    alcohol_involved        INTEGER NOT NULL DEFAULT 0,
    commercial_use          INTEGER NOT NULL DEFAULT 0,
    cause                   TEXT NOT NULL DEFAULT 'collision',
    status                  TEXT,
    status_updated_at       TEXT,
    reminders_sent          INTEGER NOT NULL DEFAULT 0,
    last_reminder_at        TEXT,
    approved_amount_inr     INTEGER,
    estimated_payable_inr   INTEGER,
    triage_reason           TEXT
);

CREATE TABLE IF NOT EXISTS claim_lines (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id   TEXT NOT NULL REFERENCES claims(claim_id),
    item       TEXT NOT NULL,
    part_type  TEXT NOT NULL,
    amount_inr INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS claim_documents (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT NOT NULL REFERENCES claims(claim_id),
    doc_type TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS claim_flags (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id TEXT NOT NULL REFERENCES claims(claim_id),
    flag     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS claim_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id    TEXT NOT NULL REFERENCES claims(claim_id),
    event_at    TEXT NOT NULL,
    actor       TEXT NOT NULL,
    event_type  TEXT NOT NULL,
    note        TEXT,
    from_status TEXT,
    to_status   TEXT
);
"""


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init() -> None:
    """Create the schema; seed from the kit JSON if the DB is empty."""
    with connect() as conn:
        conn.executescript(SCHEMA)
        empty = conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0] == 0
        if empty:
            seed(conn)


def reset() -> None:
    """Restore the database to exactly the seed data (POST /api/admin/reset)."""
    with connect() as conn:
        for table in ("claim_events", "claim_flags", "claim_documents",
                      "claim_lines", "claims", "garages", "policies"):
            conn.execute(f"DELETE FROM {table}")
        seed(conn)


def seed(conn: sqlite3.Connection) -> None:
    """Load policies, garages and seed claims from backend/data/*.json."""
    policies = _load("policies.json")["policies"]
    garages = _load("garages.json")["garages"]
    claims = _load("seed_claims.json")["claims"]

    for p in policies:
        conn.execute(
            "INSERT INTO policies VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            (p["policy_no"], p["holder_first_name"], p["city"],
             p["vehicle"]["make_model"], p["vehicle"]["reg_no"],
             p["vehicle"]["first_registration_date"], p["idv_inr"],
             p["start_date"], p["end_date"], int(p["zero_dep_addon"]),
             p["ncb_percent"], p["base_od_premium_inr"]),
        )
    for g in garages:
        conn.execute("INSERT INTO garages VALUES (?,?,?,?)",
                     (g["garage_id"], g["name"], g["city"], int(g["network"])))

    for c in claims:
        conn.execute(
            """INSERT INTO claims (
                claim_id, policy_no, claim_type, incident_date, reported_at,
                garage_id, description, driver_had_valid_licence,
                alcohol_involved, commercial_use, cause, status,
                status_updated_at, reminders_sent, last_reminder_at,
                approved_amount_inr
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (c["claim_id"], c["policy_no"], c["claim_type"], c["incident_date"],
             c["reported_at"], c["garage_id"], c["description"],
             int(c["declarations"]["driver_had_valid_licence"]),
             int(c["declarations"]["alcohol_involved"]),
             int(c["declarations"]["commercial_use"]),
             c["declarations"]["cause"], c.get("status"),
             c.get("status_updated_at"), c.get("reminders_sent", 0),
             c.get("last_reminder_at"), c.get("approved_amount_inr")),
        )
        for line in c["estimate"]:
            conn.execute("INSERT INTO claim_lines (claim_id, item, part_type, amount_inr) "
                         "VALUES (?,?,?,?)",
                         (c["claim_id"], line["item"], line["part_type"], line["amount_inr"]))
        for doc in c["documents_submitted"]:
            conn.execute("INSERT INTO claim_documents (claim_id, doc_type) VALUES (?,?)",
                         (c["claim_id"], doc))
        # One event per seed claim so timelines are not empty; the recorded_at
        # moment is the claim's reported_at.
        conn.execute("INSERT INTO claim_events (claim_id, event_at, actor, event_type, note) "
                     "VALUES (?,?,?,?,?)",
                     (c["claim_id"], c["reported_at"], "CUSTOMER", "CLAIM_FILED",
                      c["description"]))
        if c.get("status") and c.get("status_updated_at"):
            conn.execute("INSERT INTO claim_events (claim_id, event_at, actor, event_type, "
                         "from_status, to_status, note) VALUES (?,?,?,?,?,?,?)",
                         (c["claim_id"], c["status_updated_at"], "OPS",
                          "STATUS_CHANGED", None, c["status"], None))


def _load(name: str) -> dict:
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


def health() -> dict:
    """Report DB state for /api/health."""
    exists = DB_PATH.exists()
    counts: dict = {}
    if exists:
        with connect() as conn:
            for table in ("policies", "garages", "claims", "claim_lines",
                          "claim_documents", "claim_flags", "claim_events"):
                counts[table] = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    return {"exists": exists, "row_counts": counts}
