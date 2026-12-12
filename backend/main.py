"""ClaimDesk backend — FastAPI app on port 8000.

Owns the SQLite database (the only process that touches it).
Endpoints: health + admin reset (contract), the claim API (policies, garages,
queue, detail, filing, ops status change) and the Level 2 layer: triage on
filing (engine.py), the notification outbox, POST /api/admin/run-sla and the
customer NCB decision endpoint. See docs/decisions.md and
.plans/l2-engine-plan.md.
"""
from datetime import date, datetime

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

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

CLAIM_TYPES = {"accident", "theft", "flood", "glass"}
CAUSES = {"collision", "fire", "flood", "theft", "glass", "mechanical_breakdown"}

# What ops may do next, per status. Encoded here so the API rejects nonsense
# even if a client sends it (docs/decisions.md D4.3). Terminal states have no
# next step.
ALLOWED_TRANSITIONS = {
    "MANUAL_REVIEW": {"APPROVED", "REJECTED"},
    "SENIOR_REVIEW": {"APPROVED", "REJECTED", "MANUAL_REVIEW"},
    "REJECT_RECOMMENDED": {"REJECTED", "MANUAL_REVIEW"},
    "DOCS_PENDING": {"MANUAL_REVIEW"},
    "CUSTOMER_CONFIRMATION_PENDING": {"APPROVED", "AUTO_CLOSED"},
    "FAST_TRACK_APPROVED": {"SETTLED"},
    "APPROVED": {"SETTLED"},
    "SETTLED": set(),
    "REJECTED": set(),
    "AUTO_CLOSED": set(),
}


class Declarations(BaseModel):
    driver_had_valid_licence: bool = True
    alcohol_involved: bool = False
    commercial_use: bool = False
    cause: str = "collision"


class EstimateLine(BaseModel):
    item: str
    part_type: str
    amount_inr: int = Field(ge=0)


class ClaimIn(BaseModel):
    """Same shape as data/practice_claims.json (API contract, Part C).

    claim_id is optional: the customer app omits it and the server continues
    the CL-XXXX sequence; the judges send e.g. PC-1 and it is used as-is (D3.6).
    """

    claim_id: str | None = None
    policy_no: str
    claim_type: str
    incident_date: str
    reported_at: str
    garage_id: str
    description: str = ""
    declarations: Declarations = Field(default_factory=Declarations)
    documents_submitted: list[str] = Field(default_factory=list)
    estimate: list[EstimateLine] = Field(default_factory=list)


class StatusChange(BaseModel):
    status: str
    note: str
    # Optional: the amount actually settled. Level 2 fills estimated_payable_inr,
    # so settlement can inherit it; the field remains for a human override.
    approved_amount_inr: int | None = None


class Decision(BaseModel):
    """Customer response to the NCB advisory (D5.13)."""
    decision: str


class CheckIn(BaseModel):
    check_type: str
    status: str
    note: str | None = None


class ChecksIn(BaseModel):
    checks: list[CheckIn]


def _next_statuses(status: str | None) -> list[str]:
    return sorted(ALLOWED_TRANSITIONS.get(status or "", set()))


def _valid_date(value: str, field: str) -> str:
    try:
        date.fromisoformat(value)
    except ValueError:
        raise HTTPException(400, f"{field} must be an ISO date (YYYY-MM-DD), got {value!r}")
    return value


def _valid_timestamp(value: str, field: str) -> str:
    try:
        datetime.fromisoformat(value)
    except ValueError:
        raise HTTPException(
            400, f"{field} must be an ISO timestamp (YYYY-MM-DDTHH:MM:SS), got {value!r}"
        )
    return value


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


@app.get("/api/policies")
def get_policy(reg_no: str = Query(..., min_length=1)) -> dict:
    """Look a policy up by number plate. This is the customer app's entry step."""
    policy = db.find_policy_by_reg(reg_no)
    if not policy:
        raise HTTPException(404, "No policy found for that registration number.")
    today = date.today().isoformat()
    return {
        "policy": policy,
        "today": today,
        "active": policy["start_date"] <= today <= policy["end_date"],
    }


@app.get("/api/customers")
def get_customer(name: str = Query(..., min_length=1)) -> dict:
    """Demo login by holder name: every policy plus every claim (D6.6).

    Additive to the contract; the ops app and the claim endpoints are
    unchanged. There is no password or token: the name is a lookup key (D6.2).
    """
    portfolio = db.find_customer(name)
    if not portfolio:
        raise HTTPException(404, "No policies found for that name.")
    return portfolio


@app.get("/api/garages")
def get_garages() -> dict:
    """Garage choices for the filing form, with city and cashless (network) flag."""
    return {"garages": db.list_garages()}


@app.get("/api/claims")
def get_claims(reg_no: str | None = None) -> dict:
    """Claim list. Ops calls it unfiltered (the queue); the customer app passes
    reg_no to see only that vehicle's claims. Newest first."""
    return {"claims": db.list_claims(reg_no)}


@app.get("/api/claims/{claim_id}")
def get_claim(claim_id: str) -> dict:
    """One claim with everything attached: policy, vehicle, garage, estimate
    lines, documents, flags, full event history and the valid next statuses."""
    detail = db.claim_detail(claim_id)
    if not detail:
        raise HTTPException(404, "Claim not found.")
    detail["next_statuses"] = _next_statuses(detail["claim"]["status"])
    return detail


@app.post("/api/claims", status_code=201)
def file_claim(payload: ClaimIn) -> dict:
    """File one claim and triage it (API contract, Part C; D4.4/D5.1).

    Both the customer app and the judges' script use this endpoint. The engine
    fills status, flags, estimated_payable_inr, missing_documents and the
    notifications it wrote to the outbox.
    """
    claim_type = payload.claim_type.strip().lower()
    if claim_type not in CLAIM_TYPES:
        raise HTTPException(400, f"claim_type must be one of {sorted(CLAIM_TYPES)}")
    cause = payload.declarations.cause.strip().lower()
    if cause not in CAUSES:
        raise HTTPException(400, f"cause must be one of {sorted(CAUSES)}")
    _valid_date(payload.incident_date, "incident_date")
    _valid_timestamp(payload.reported_at, "reported_at")

    if not db.find_policy(payload.policy_no):
        raise HTTPException(400, f"Unknown policy_no {payload.policy_no!r}")
    if not db.find_garage(payload.garage_id):
        raise HTTPException(400, f"Unknown garage_id {payload.garage_id!r}")
    if payload.claim_id and db.claim_exists(payload.claim_id):
        raise HTTPException(409, f"Claim {payload.claim_id} already exists.")

    result = db.create_claim({
        "claim_id": payload.claim_id,
        "policy_no": payload.policy_no,
        "claim_type": claim_type,
        "incident_date": payload.incident_date,
        "reported_at": payload.reported_at,
        "garage_id": payload.garage_id,
        "description": payload.description,
        "driver_had_valid_licence": payload.declarations.driver_had_valid_licence,
        "alcohol_involved": payload.declarations.alcohol_involved,
        "commercial_use": payload.declarations.commercial_use,
        "cause": cause,
        "documents_submitted": payload.documents_submitted,
        "estimate": [line.model_dump() for line in payload.estimate],
    })
    return {
        "claim_id": result["claim_id"],
        "status": result["status"],
        "flags": result["flags"],
        "estimated_payable_inr": result["estimated_payable_inr"],
        "missing_documents": result["missing_documents"],
        "notifications": result["notifications"],
    }


@app.post("/api/admin/run-sla")
def run_sla(body: dict) -> dict:
    """B5: advance the SLA job to a given IST moment (contract shape).

    Body: {"now": "2026-12-12T18:00:00"}. Returns one action per affected
    claim. Safe to call repeatedly: a breach is reported once per status
    episode, and reminders advance at most once per run (D5.9).
    """
    now = (body or {}).get("now")
    if not now:
        raise HTTPException(400, "Body must include now, e.g. {\"now\": \"2026-12-12T18:00:00\"}.")
    _valid_timestamp(now, "now")
    return {"actions": db.run_sla(now)}


@app.post("/api/claims/{claim_id}/decision")
def decide(claim_id: str, decision: Decision) -> dict:
    """Customer answers the NCB advisory (D5.13).

    Only valid from CUSTOMER_CONFIRMATION_PENDING: accept moves the claim to
    APPROVED (ops still settles) and decline closes it as AUTO_CLOSED.
    """
    detail = db.claim_detail(claim_id)
    if not detail:
        raise HTTPException(404, "Claim not found.")
    choice = decision.decision.strip().lower()
    if choice not in {"accept", "decline"}:
        raise HTTPException(400, "decision must be 'accept' or 'decline'.")
    current = detail["claim"]["status"]
    if current != "CUSTOMER_CONFIRMATION_PENDING":
        raise HTTPException(
            409,
            f"{claim_id} is {current}; a decision is only possible while the claim "
            "is waiting for the customer.",
        )
    target = "APPROVED" if choice == "accept" else "AUTO_CLOSED"
    note = f"Customer {'accepted' if choice == 'accept' else 'declined'} the NCB trade-off."
    db.change_status(claim_id, target, note, actor="CUSTOMER", notify=False)
    updated = db.claim_detail(claim_id)
    updated["next_statuses"] = _next_statuses(updated["claim"]["status"])
    return updated


@app.patch("/api/claims/{claim_id}/checks")
def update_checks(claim_id: str, payload: ChecksIn) -> dict:
    """Ops verifies the three customer declarations (D7.5).

    Layered on top of triage: the engine's R2 decision is unchanged; this is a
    recorded human check that the customer can see.
    """
    if not payload.checks:
        raise HTTPException(400, "Send at least one check.")
    for item in payload.checks:
        if item.check_type not in db.CHECK_TYPES:
            raise HTTPException(400, f"Unknown check_type {item.check_type!r}.")
        if item.status not in db.CHECK_STATUSES:
            raise HTTPException(
                400, f"status must be one of {sorted(db.CHECK_STATUSES)}.")
    checks = [item.model_dump() for item in payload.checks]
    updated = db.set_declaration_checks(claim_id, checks)
    if updated is None:
        raise HTTPException(404, "Claim not found.")
    return {"claim_id": claim_id, "declaration_checks": updated}


@app.patch("/api/claims/{claim_id}")
def update_status(claim_id: str, change: StatusChange) -> dict:
    """Ops changes the status with a required note; every change is an audit
    event (O2.3). Only transitions in ALLOWED_TRANSITIONS are accepted."""
    detail = db.claim_detail(claim_id)
    if not detail:
        raise HTTPException(404, "Claim not found.")
    target = change.status.strip().upper()
    note = change.note.strip()
    if not note:
        raise HTTPException(400, "A note is required for every status change.")
    current = detail["claim"]["status"]
    allowed = ALLOWED_TRANSITIONS.get(current or "", set())
    if target not in allowed:
        raise HTTPException(
            400,
            f"Cannot move {claim_id} from {current} to {target}. "
            f"Valid next statuses: {sorted(allowed) or 'none (terminal status)'}",
        )
    amount = change.approved_amount_inr
    if amount is not None and amount < 0:
        raise HTTPException(400, "approved_amount_inr cannot be negative.")
    if target == "SETTLED":
        amount = amount if amount is not None else detail["claim"]["estimated_payable_inr"]
        if amount is None:
            raise HTTPException(
                400,
                "Settling a claim needs approved_amount_inr: this claim was never "
                "assessed by the engine, so it has no computed payout.",
            )
    elif amount is not None:
        raise HTTPException(400, "approved_amount_inr is only valid when moving to SETTLED.")
    db.change_status(claim_id, target, note, amount)
    updated = db.claim_detail(claim_id)
    updated["next_statuses"] = _next_statuses(updated["claim"]["status"])
    return updated
