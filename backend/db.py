"""SQLite plumbing for ClaimDesk.

Schema per docs/schema.md (decisions D3.1-D3.6). Seeded from the kit's JSON
files on first run only - data must survive a restart, so startup never
reseeds. POST /api/admin/reset restores exactly the seed data.
"""
import json
import re
import sqlite3
from contextlib import contextmanager
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import engine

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

-- Level 2 (D5.2): the engine's full working, stored once so the ops "show the
-- maths" view never changes when the code changes (schema D3.4).
CREATE TABLE IF NOT EXISTS claim_assessments (
    claim_id TEXT PRIMARY KEY REFERENCES claims(claim_id),
    payload  TEXT NOT NULL
);

-- Level 2 outbox (B4/D5.10). Nothing is actually sent; this is the record an
-- ops person (and the judges) can inspect.
CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    claim_id   TEXT NOT NULL REFERENCES claims(claim_id),
    created_at TEXT NOT NULL,
    recipient  TEXT NOT NULL,
    template   TEXT NOT NULL,
    body       TEXT NOT NULL DEFAULT ''
);

-- Ops verification of the three customer declarations (D7.5). A missing row
-- means PENDING; the engine still uses the customer's answers for R2.
CREATE TABLE IF NOT EXISTS claim_checks (
    claim_id   TEXT NOT NULL REFERENCES claims(claim_id),
    check_type TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'PENDING',
    note       TEXT,
    updated_at TEXT,
    PRIMARY KEY (claim_id, check_type)
);
"""

CHECK_TYPES = ("LICENCE", "ALCOHOL", "COMMERCIAL")
CHECK_LABELS = {
    "LICENCE": "Driving licence",
    "ALCOHOL": "Alcohol or drugs",
    "COMMERCIAL": "Commercial use",
}
CHECK_STATUSES = {"PENDING", "VERIFIED", "ISSUE"}


def connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@contextmanager
def session():
    """One connection per request: commits on success, rolls back on error,
    always closes. (sqlite3's own ``with conn`` only commits, it never closes.)"""
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def now_ist() -> str:
    """Current IST timestamp in the project's convention: no timezone suffix."""
    return (datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)).strftime(
        "%Y-%m-%dT%H:%M:%S"
    )


def init() -> None:
    """Create the schema; seed from the kit JSON if the DB is empty."""
    with session() as conn:
        conn.executescript(SCHEMA)
        empty = conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0] == 0
        if empty:
            seed(conn)


def reset() -> None:
    """Restore the database to exactly the seed data (POST /api/admin/reset)."""
    with session() as conn:
        for table in ("claim_checks", "notifications", "claim_assessments",
                      "claim_events", "claim_flags", "claim_documents",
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
        with session() as conn:
            for table in ("policies", "garages", "claims", "claim_lines",
                          "claim_documents", "claim_flags", "claim_events",
                          "claim_assessments", "notifications"):
                counts[table] = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    return {"exists": exists, "row_counts": counts}


# ---------------------------------------------------------------------------
# Reads and writes for the claim endpoints. All SQL lives here; main.py only
# speaks HTTP. JSON names follow docs/schema.md exactly.
# ---------------------------------------------------------------------------

PLACEHOLDER_STATUS = "MANUAL_REVIEW"

# B1 required documents by claim type. The single source of truth lives in
# engine.REQUIRED_DOCUMENTS (the engine's R3 rule uses it too).
REQUIRED_DOCUMENTS = engine.REQUIRED_DOCUMENTS


def normalize_reg(value: str) -> str:
    """Plate lookup ignores case, spaces and dashes (D2.8/D2.9)."""
    return re.sub(r"[^A-Z0-9]", "", (value or "").upper())


def _policy_dict(row: sqlite3.Row) -> dict:
    return {
        "policy_no": row["policy_no"],
        "holder_first_name": row["holder_first_name"],
        "city": row["city"],
        "vehicle": {
            "make_model": row["make_model"],
            "reg_no": row["reg_no"],
            "first_registration_date": row["first_registration_date"],
        },
        "idv_inr": row["idv_inr"],
        "start_date": row["start_date"],
        "end_date": row["end_date"],
        "zero_dep_addon": bool(row["zero_dep_addon"]),
        "ncb_percent": row["ncb_percent"],
        "base_od_premium_inr": row["base_od_premium_inr"],
    }


def _garage_dict(row: sqlite3.Row) -> dict:
    return {
        "garage_id": row["garage_id"],
        "name": row["name"],
        "city": row["city"],
        "network": bool(row["network"]),
    }


def _claim_dict(row: sqlite3.Row) -> dict:
    claim = dict(row)
    for key in ("driver_had_valid_licence", "alcohol_involved", "commercial_use"):
        claim[key] = bool(claim[key])
    if "garage_network" in claim:
        claim["garage_network"] = bool(claim["garage_network"])
    return claim


def find_policy_by_reg(reg_no: str) -> dict | None:
    target = normalize_reg(reg_no)
    with session() as conn:
        rows = conn.execute("SELECT * FROM policies").fetchall()
    for row in rows:  # 12 rows; comparing in Python keeps the match typo-tolerant
        if normalize_reg(row["reg_no"]) == target:
            return _policy_dict(row)
    return None


def find_policy(policy_no: str) -> dict | None:
    with session() as conn:
        row = conn.execute("SELECT * FROM policies WHERE policy_no = ?",
                           (policy_no,)).fetchone()
    return _policy_dict(row) if row else None


def normalize_name(value: str) -> str:
    """Name lookup ignores case and extra spaces (D6.4)."""
    return " ".join((value or "").split()).casefold()


def find_customer(name: str) -> dict | None:
    """One demo-login payload: the customer's policies and all their claims.

    There is no customers table (D6.7); a person is every policy whose
    holder_first_name normalises to the same string (D6.4). Returns None when
    nothing matches. Policies are ordered active first, then by policy number.
    """
    target = normalize_name(name)
    if not target:
        return None
    with session() as conn:
        rows = conn.execute("SELECT * FROM policies").fetchall()
        matches = [row for row in rows
                   if normalize_name(row["holder_first_name"]) == target]
        if not matches:
            return None
        policy_nos = [row["policy_no"] for row in matches]
        marks = ",".join("?" * len(policy_nos))
        claim_rows = conn.execute(
            CLAIM_LIST_SQL + f" WHERE c.policy_no IN ({marks})", policy_nos,
        ).fetchall()
        claims = [_claim_dict(row) for row in claim_rows]
        flags = _flags_map(conn, [c["claim_id"] for c in claims])
    today = date.today().isoformat()
    policies = []
    for row in matches:
        policy = _policy_dict(row)
        policies.append({
            "policy": policy,
            "active": policy["start_date"] <= today <= policy["end_date"],
        })
    policies.sort(key=lambda item: (not item["active"], item["policy"]["policy_no"]))
    for claim in claims:
        claim["flags"] = flags.get(claim["claim_id"], [])
    claims.sort(key=lambda c: c["reported_at"], reverse=True)
    return {
        "customer": {"name": matches[0]["holder_first_name"]},
        "today": today,
        "policies": policies,
        "claims": claims,
    }


def list_garages() -> list[dict]:
    with session() as conn:
        rows = conn.execute("SELECT * FROM garages ORDER BY city, name").fetchall()
    return [_garage_dict(row) for row in rows]


def find_garage(garage_id: str) -> dict | None:
    with session() as conn:
        row = conn.execute("SELECT * FROM garages WHERE garage_id = ?",
                           (garage_id,)).fetchone()
    return _garage_dict(row) if row else None


def claim_exists(claim_id: str) -> bool:
    with session() as conn:
        return conn.execute("SELECT 1 FROM claims WHERE claim_id = ?",
                            (claim_id,)).fetchone() is not None


def _flags_map(conn: sqlite3.Connection, claim_ids: list[str]) -> dict[str, list[str]]:
    if not claim_ids:
        return {}
    marks = ",".join("?" * len(claim_ids))
    rows = conn.execute(
        f"SELECT claim_id, flag FROM claim_flags WHERE claim_id IN ({marks}) ORDER BY id",
        claim_ids,
    ).fetchall()
    flags: dict[str, list[str]] = {}
    for row in rows:
        flags.setdefault(row["claim_id"], []).append(row["flag"])
    return flags


CLAIM_LIST_SQL = """
SELECT c.*, p.reg_no, p.make_model, p.holder_first_name,
       g.name AS garage_name, g.city AS garage_city, g.network AS garage_network
FROM claims c
JOIN policies p ON p.policy_no = c.policy_no
JOIN garages  g ON g.garage_id = c.garage_id
"""


def list_claims(reg_no: str | None = None) -> list[dict]:
    """All claims, newest first; pass a plate to scope to one vehicle."""
    with session() as conn:
        rows = conn.execute(CLAIM_LIST_SQL).fetchall()
        claims = [_claim_dict(row) for row in rows]
        flags = _flags_map(conn, [c["claim_id"] for c in claims])
    if reg_no:
        target = normalize_reg(reg_no)
        claims = [c for c in claims if normalize_reg(c["reg_no"]) == target]
    for claim in claims:
        claim["flags"] = flags.get(claim["claim_id"], [])
    claims.sort(key=lambda c: c["reported_at"], reverse=True)
    return claims


def claim_detail(claim_id: str) -> dict | None:
    with session() as conn:
        claim_row = conn.execute(CLAIM_LIST_SQL + " WHERE c.claim_id = ?",
                                 (claim_id,)).fetchone()
        if not claim_row:
            return None
        policy_row = conn.execute("SELECT * FROM policies WHERE policy_no = ?",
                                  (claim_row["policy_no"],)).fetchone()
        garage_row = conn.execute("SELECT * FROM garages WHERE garage_id = ?",
                                  (claim_row["garage_id"],)).fetchone()
        lines = conn.execute(
            "SELECT id, item, part_type, amount_inr FROM claim_lines "
            "WHERE claim_id = ? ORDER BY id", (claim_id,)).fetchall()
        documents = conn.execute(
            "SELECT doc_type FROM claim_documents WHERE claim_id = ? ORDER BY id",
            (claim_id,)).fetchall()
        flags = _flags_map(conn, [claim_id]).get(claim_id, [])
        events = conn.execute(
            "SELECT id, event_at, actor, event_type, note, from_status, to_status "
            "FROM claim_events WHERE claim_id = ? ORDER BY event_at, id",
            (claim_id,)).fetchall()
        assessment_row = conn.execute(
            "SELECT payload FROM claim_assessments WHERE claim_id = ?",
            (claim_id,)).fetchone()
        notifications = conn.execute(
            "SELECT id, created_at, recipient, template, body FROM notifications "
            "WHERE claim_id = ? ORDER BY id", (claim_id,)).fetchall()
        checks = declaration_checks(conn, claim_id)
    document_types = [row["doc_type"] for row in documents]
    required = REQUIRED_DOCUMENTS.get(claim_row["claim_type"], [])
    return {
        "claim": _claim_dict(claim_row),
        "policy": _policy_dict(policy_row),
        "garage": _garage_dict(garage_row),
        "lines": [dict(row) for row in lines],
        "documents": document_types,
        "missing_documents": [doc for doc in required if doc not in document_types],
        "flags": flags,
        "events": [dict(row) for row in events],
        "assessment": json.loads(assessment_row["payload"]) if assessment_row else None,
        "notifications": [dict(row) for row in notifications],
        "declaration_checks": checks,
    }


def declaration_checks(conn: sqlite3.Connection, claim_id: str) -> list[dict]:
    """The three customer declarations with their ops verification state.

    A missing row is PENDING; seed claims have no rows (D7.5).
    """
    rows = {row["check_type"]: row for row in conn.execute(
        "SELECT check_type, status, note, updated_at FROM claim_checks "
        "WHERE claim_id = ?", (claim_id,))}
    return [
        {
            "check_type": check_type,
            "label": CHECK_LABELS[check_type],
            "status": rows[check_type]["status"] if check_type in rows else "PENDING",
            "note": rows[check_type]["note"] if check_type in rows else None,
            "updated_at": rows[check_type]["updated_at"] if check_type in rows else None,
        }
        for check_type in CHECK_TYPES
    ]


def set_declaration_checks(claim_id: str, checks: list[dict]) -> list[dict] | None:
    """Upsert ops verification of declarations, with an audit event per change."""
    with session() as conn:
        if not conn.execute("SELECT 1 FROM claims WHERE claim_id = ?",
                            (claim_id,)).fetchone():
            return None
        for item in checks:
            check_type = item["check_type"]
            status = item["status"]
            note = (item.get("note") or "").strip() or None
            previous = conn.execute(
                "SELECT status, note FROM claim_checks "
                "WHERE claim_id = ? AND check_type = ?",
                (claim_id, check_type)).fetchone()
            if (previous and previous["status"] == status
                    and (previous["note"] or None) == note):
                continue
            at = now_ist()
            conn.execute(
                "INSERT INTO claim_checks (claim_id, check_type, status, note, updated_at) "
                "VALUES (?,?,?,?,?) ON CONFLICT(claim_id, check_type) DO UPDATE SET "
                "status = excluded.status, note = excluded.note, "
                "updated_at = excluded.updated_at",
                (claim_id, check_type, status, note, at))
            label = CHECK_LABELS.get(check_type, check_type)
            detail = f"{label}: {status.lower()}" + (f" — {note}" if note else "")
            conn.execute(
                "INSERT INTO claim_events (claim_id, event_at, actor, event_type, note) "
                "VALUES (?,?,?,?,?)",
                (claim_id, at, "OPS", "DECLARATION_CHECKED", detail))
        return declaration_checks(conn, claim_id)


def next_claim_id(conn: sqlite3.Connection) -> str:
    """Continue the CL-XXXX sequence from the highest CL id already stored (D3.6)."""
    highest = 0
    for (claim_id,) in conn.execute("SELECT claim_id FROM claims"):
        match = re.fullmatch(r"CL-(\d+)", claim_id or "")
        if match:
            highest = max(highest, int(match.group(1)))
    return f"CL-{highest + 1:04d}" if highest else "CL-0101"


def _insert_notification(conn: sqlite3.Connection, claim_id: str, created_at: str,
                         recipient: str, template: str, body: str) -> None:
    conn.execute(
        "INSERT INTO notifications (claim_id, created_at, recipient, template, body) "
        "VALUES (?,?,?,?,?)",
        (claim_id, created_at, recipient, template, body),
    )


def create_claim(data: dict) -> dict:
    """Insert a filed claim, triage it, and store every Level 2 artefact.

    The insert and the assessment share one transaction (D5.1): either the
    claim exists with a status, flags, payout and outbox rows, or nothing was
    written. Returns the contract fields for POST /api/claims.
    """
    with session() as conn:
        claim_id = data.get("claim_id") or next_claim_id(conn)
        reported_at = data["reported_at"]
        conn.execute(
            """INSERT INTO claims (
                claim_id, policy_no, claim_type, incident_date, reported_at,
                garage_id, description, driver_had_valid_licence,
                alcohol_involved, commercial_use, cause, status,
                status_updated_at, reminders_sent, last_reminder_at,
                approved_amount_inr, estimated_payable_inr, triage_reason
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (claim_id, data["policy_no"], data["claim_type"], data["incident_date"],
             reported_at, data["garage_id"], data.get("description", ""),
             int(data.get("driver_had_valid_licence", True)),
             int(data.get("alcohol_involved", False)),
             int(data.get("commercial_use", False)),
             data.get("cause", "collision"), PLACEHOLDER_STATUS, reported_at,
             0, None, None, None, None),
        )
        for line in data.get("estimate", []):
            conn.execute(
                "INSERT INTO claim_lines (claim_id, item, part_type, amount_inr) "
                "VALUES (?,?,?,?)",
                (claim_id, line["item"], line["part_type"], line["amount_inr"]),
            )
        for doc_type in data.get("documents_submitted", []):
            conn.execute(
                "INSERT INTO claim_documents (claim_id, doc_type) VALUES (?,?)",
                (claim_id, doc_type),
            )
        conn.execute(
            "INSERT INTO claim_events (claim_id, event_at, actor, event_type, note) "
            "VALUES (?,?,?,?,?)",
            (claim_id, reported_at, "CUSTOMER", "CLAIM_FILED",
             data.get("description", "")),
        )

        policy_row = conn.execute("SELECT * FROM policies WHERE policy_no = ?",
                                  (data["policy_no"],)).fetchone()
        garage_row = conn.execute("SELECT * FROM garages WHERE garage_id = ?",
                                  (data["garage_id"],)).fetchone()
        documents = [row["doc_type"] for row in conn.execute(
            "SELECT doc_type FROM claim_documents WHERE claim_id = ? ORDER BY id",
            (claim_id,))]
        history = [dict(row) for row in conn.execute(
            "SELECT claim_id, incident_date, status FROM claims WHERE policy_no = ?",
            (data["policy_no"],))]
        claim = dict(data, claim_id=claim_id)

        result = engine.triage(
            claim, _policy_dict(policy_row), _garage_dict(garage_row),
            history, documents,
        )

        conn.execute(
            "UPDATE claims SET status = ?, status_updated_at = ?, "
            "estimated_payable_inr = ?, triage_reason = ? WHERE claim_id = ?",
            (result["status"], reported_at, result["estimated_payable_inr"],
             result["triage_reason"], claim_id),
        )
        for flag in result["flags"]:
            conn.execute("INSERT INTO claim_flags (claim_id, flag) VALUES (?,?)",
                         (claim_id, flag))
        conn.execute(
            "INSERT INTO claim_assessments (claim_id, payload) VALUES (?,?)",
            (claim_id, json.dumps(result["assessment"], ensure_ascii=False)),
        )
        for row in result["notification_rows"]:
            _insert_notification(conn, claim_id, reported_at, row["recipient"],
                                 row["template"], row["body"])
        conn.execute(
            "INSERT INTO claim_events (claim_id, event_at, actor, event_type, note, "
            "from_status, to_status) VALUES (?,?,?,?,?,?,?)",
            (claim_id, reported_at, "ENGINE", "STATUS_CHANGED",
             result["triage_reason"], PLACEHOLDER_STATUS, result["status"]),
        )
        conn.execute(
            "INSERT INTO claim_events (claim_id, event_at, actor, event_type, note) "
            "VALUES (?,?,?,?,?)",
            (claim_id, reported_at, "ENGINE", "TRIAGED", result["triage_reason"]),
        )
    return {"claim_id": claim_id, **result}



def change_status(claim_id: str, to_status: str, note: str,
                  approved_amount_inr: int | None = None,
                  actor: str = "OPS", notify: bool = True) -> str | None:
    """Status change: update the claim and append an audit event.

    Transition validity is checked in main.py before this runs. Leaving
    DOCS_PENDING resets the reminder counters (D5.11) so a claim that comes
    back to docs-pending gets a fresh 3-reminder / 15-day clock. Ops changes
    that end in REJECTED/SETTLED also write a customer notification (D5.10);
    customer decisions pass notify=False because the customer already knows.
    Returns the new status_updated_at, or None when the claim does not exist.
    """
    stamp = now_ist()
    with session() as conn:
        row = conn.execute(
            "SELECT status, policy_no, claim_type FROM claims WHERE claim_id = ?",
            (claim_id,)).fetchone()
        if not row:
            return None
        from_status = row["status"]
        reset_counters = from_status == "DOCS_PENDING" and to_status != "DOCS_PENDING"
        sets = ["status = ?", "status_updated_at = ?"]
        params: list = [to_status, stamp]
        if reset_counters:
            sets += ["reminders_sent = 0", "last_reminder_at = NULL"]
        if approved_amount_inr is not None:
            sets.append("approved_amount_inr = ?")
            params.append(approved_amount_inr)
        params.append(claim_id)
        conn.execute(f"UPDATE claims SET {', '.join(sets)} WHERE claim_id = ?", params)
        conn.execute(
            "INSERT INTO claim_events (claim_id, event_at, actor, event_type, note, "
            "from_status, to_status) VALUES (?,?,?,?,?,?,?)",
            (claim_id, stamp, actor, "STATUS_CHANGED", note, from_status, to_status),
        )
        if notify and to_status == "REJECTED":
            _insert_notification(
                conn, claim_id, stamp, "CUSTOMER", "REJECTED",
                "Your claim was rejected after review. Reply to this message if you "
                "want the decision explained.",
            )
        elif notify and to_status == "SETTLED":
            amount = approved_amount_inr if approved_amount_inr is not None else 0
            _insert_notification(
                conn, claim_id, stamp, "CUSTOMER", "SETTLED",
                f"Your claim was settled. ₹{amount:,} is being paid to you.",
            )
    return stamp


def _missing_for(conn: sqlite3.Connection, claim_id: str, claim_type: str) -> list[str]:
    documents = [row["doc_type"] for row in conn.execute(
        "SELECT doc_type FROM claim_documents WHERE claim_id = ? ORDER BY id",
        (claim_id,))]
    return [doc for doc in REQUIRED_DOCUMENTS.get(claim_type, [])
            if doc not in documents]


def run_sla(now: str) -> list[dict]:
    """B5 on demand: advance reminders, auto-close stale docs-pending claims and
    flag overdue reviews. Returns the contract's action rows, sorted by claim id.
    """
    actions: list[dict] = []
    with session() as conn:
        rows = conn.execute(
            "SELECT claim_id, claim_type, status, status_updated_at, reminders_sent, "
            "last_reminder_at FROM claims ORDER BY claim_id"
        ).fetchall()
        for row in rows:
            if not row["status_updated_at"]:
                continue
            breached = conn.execute(
                "SELECT 1 FROM claim_events WHERE claim_id = ? AND "
                "event_type = 'SLA_BREACH' AND event_at >= ?",
                (row["claim_id"], row["status_updated_at"]),
            ).fetchone() is not None
            action = engine.sla_decision(
                row["status"], row["status_updated_at"], row["reminders_sent"],
                row["last_reminder_at"], breached, now,
            )
            if not action:
                continue
            claim_id = row["claim_id"]

            if action == "REMINDER_SENT":
                conn.execute(
                    "UPDATE claims SET reminders_sent = reminders_sent + 1, "
                    "last_reminder_at = ? WHERE claim_id = ?", (now, claim_id))
                missing = _missing_for(conn, claim_id, row["claim_type"])
                conn.execute(
                    "INSERT INTO claim_events (claim_id, event_at, actor, event_type, "
                    "note) VALUES (?,?,?,?,?)",
                    (claim_id, now, "SLA_JOB", "REMINDER_SENT",
                     "Reminder for: " + ", ".join(missing)))
                _insert_notification(
                    conn, claim_id, now, "CUSTOMER", "REMINDER",
                    "We still need: " + ", ".join(missing) + ".")
            elif action == "AUTO_CLOSED":
                conn.execute(
                    "UPDATE claims SET status = 'AUTO_CLOSED', status_updated_at = ? "
                    "WHERE claim_id = ?", (now, claim_id))
                conn.execute(
                    "INSERT INTO claim_events (claim_id, event_at, actor, event_type, "
                    "note, from_status, to_status) VALUES (?,?,?,?,?,?,?)",
                    (claim_id, now, "SLA_JOB", "STATUS_CHANGED",
                     "Three reminders sent and 15 days passed without the documents.",
                     "DOCS_PENDING", "AUTO_CLOSED"))
                _insert_notification(
                    conn, claim_id, now, "CUSTOMER", "AUTO_CLOSED",
                    "We closed this claim because the documents never arrived. You can "
                    "file again when you have them.")
            else:  # SLA_BREACH
                conn.execute(
                    "INSERT INTO claim_events (claim_id, event_at, actor, event_type, "
                    "note) VALUES (?,?,?,?,?)",
                    (claim_id, now, "SLA_JOB", "SLA_BREACH",
                     "Waiting more than 48 hours in " + row["status"] + "."))
                _insert_notification(
                    conn, claim_id, now, "OPS", "SLA_BREACH",
                    f"{claim_id} has been in {row['status']} for more than 48 hours.")

            actions.append({"claim_id": claim_id, "action": action})
    return actions

