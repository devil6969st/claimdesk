# Database schema — ClaimDesk (decided 2026-12-12, decisions D3.1–D3.6)

SQLite, single file `backend/claimdesk.db`. Field names mirror the API contract's
JSON names exactly (`policy_no`, `claim_type`, `amount_inr`, …) so seeding and
API serialization never translate names.

## Tables

### policies  (seeded from data/policies.json)
| column               | type    | notes                                    |
| -------------------- | ------- | ---------------------------------------- |
| policy_no            | TEXT PK | e.g. MP-1006                             |
| holder_first_name    | TEXT    |                                          |
| city                 | TEXT    |                                          |
| make_model           | TEXT    | vehicle flat on policy (D3.2)            |
| reg_no               | TEXT U  | plate lookup (D2.8); the UI indexes by holder name since D6.1 |
| first_registration_date | TEXT | drives metal depreciation by car age     |
| idv_inr              | INTEGER |                                          |
| start_date           | TEXT    | policy year; M-7 active check           |
| end_date             | TEXT    |                                          |
| zero_dep_addon       | INTEGER | 0/1                                      |
| ncb_percent          | INTEGER | NCB advisory input (R6)                  |
| base_od_premium_inr  | INTEGER | NCB at stake = ncb_percent × this         |

14 policies: the 12 vendored kit policies plus MP-1013 (Neha's second, active car)
and MP-1014 (Priyanka's expired second car), added for the D6 login/portfolio demo
(D6.7). There is still no customers table; a person is every row with the same
normalised `holder_first_name` (D6.4).

### garages  (seeded from data/garages.json)
| column    | type    | notes                          |
| --------- | ------- | ------------------------------ |
| garage_id | TEXT PK | e.g. G-01                      |
| name      | TEXT    |                                |
| city      | TEXT    | filing location filter (D7.1)  |
| network   | INTEGER | 0/1; cashless flag (M-8, R7)   |

### claims  (seeded from data/seed_claims.json; new claims from customer app or POST /api/claims)
| column                | type    | notes                                        |
| --------------------- | ------- | -------------------------------------------- |
| claim_id              | TEXT PK | seed CL-01xx; customer-filed: next CL-XXXX after max (D3.6); judge-supplied IDs (PC-1) accepted as-is |
| policy_no             | TEXT FK | → policies                                   |
| claim_type            | TEXT    | accident / theft / flood / glass             |
| incident_date         | TEXT    |                                              |
| reported_at           | TEXT    | IST, no timezone suffix                       |
| garage_id             | TEXT FK | → garages                                    |
| description           | TEXT    |                                              |
| driver_had_valid_licence | INTEGER | declarations flattened to columns (M-6 exclusion input) |
| alcohol_involved      | INTEGER |                                              |
| commercial_use        | INTEGER |                                              |
| cause                 | TEXT    | collision / fire / flood / theft / glass / mechanical_breakdown |
| status                | TEXT    | stored at triage time (D3.4)                 |
| status_updated_at     | TEXT    | SLA job reads/writes (S1–S3)                 |
| reminders_sent        | INTEGER | SLA counter                                  |
| last_reminder_at      | TEXT    | SLA counter                                  |
| approved_amount_inr   | INTEGER | present on seed SETTLED/FAST_TRACK claims     |
| estimated_payable_inr | INTEGER | payout estimate, stored at triage            |
| triage_reason         | TEXT    | e.g. "R7: payout ₹6,750 ≤ ₹25,000, network garage → fast track" |

### claim_lines  (estimate rows; child table D3.1)
| column     | type    | notes                               |
| ---------- | ------- | ----------------------------------- |
| id         | INTEGER PK AUTOINCREMENT |                  |
| claim_id   | TEXT FK | → claims                            |
| item       | TEXT    | e.g. "Rear bumper"                  |
| part_type  | TEXT    | plastic/rubber… per M-4 table; `total` for theft |
| amount_inr | INTEGER |                                     |

### claim_documents  (submitted docs; child table D3.1)
| column   | type    | notes                  |
| -------- | ------- | ---------------------- |
| id       | INTEGER PK AUTOINCREMENT |             |
| claim_id | TEXT FK | → claims               |
| doc_type | TEXT    | RC / DRIVING_LICENCE / REPAIR_ESTIMATE / PHOTOS / FIR / BOTH_KEYS |

### claim_flags  (one row per raised flag; D3.5)
| column   | type    | notes           |
| -------- | ------- | --------------- |
| id       | INTEGER PK AUTOINCREMENT |    |
| claim_id | TEXT FK | → claims        |
| flag     | TEXT    | EARLY_CLAIM, LATE_INTIMATION, DUPLICATE_SUSPECTED, TOTAL_LOSS_CANDIDATE, HIGH_VALUE, ZERO_DEP_EXHAUSTED, NCB_ADVISORY, POLICY_INACTIVE, EXCLUSION |

### claim_events  (one table for customer timeline + ops audit trail; D3.3)
| column       | type    | notes                          |
| ------------ | ------- | ------------------------------ |
| id           | INTEGER PK AUTOINCREMENT |                   |
| claim_id     | TEXT FK | → claims                       |
| event_at     | TEXT    | IST, no suffix                 |
| actor        | TEXT    | CUSTOMER / OPS / ENGINE / SLA_JOB |
| event_type   | TEXT    | e.g. CLAIM_FILED, STATUS_CHANGED, NOTE_ADDED, DOCS_MISSING, TRIAGED, REMINDER_SENT |
| note         | TEXT    | free text (ops notes live here) |
| from_status  | TEXT    | nullable                       |
| to_status    | TEXT    | nullable                       |

## Decision index
- D3.1 Child tables (claim_lines, claim_documents) over JSON columns — SQL-walkable
  by Level 2, filterable by ops, 1:1 with the estimate 'add a row' UI.
- D3.2 Vehicle flat on policies — strictly 1 vehicle per policy in the data;
  reg_no stays the lookup key.
- D3.3 One claim_events table serves customer timeline + ops audit — one write path,
  no sync bugs; brief's audit requirement and tracking screen read the same rows.
- D3.4 Computed results stored at triage time — seed data forces status/counters
  anyway; SLA job mutates counters; stable explainable answers (no silent
  rewrites of history if code changes).
- D3.5 claim_flags table — queue filters by flag (O1.5), detail lists flags.
- D3.6 Customer-filed claims continue the CL-XXXX sequence from the DB max;
  judge-supplied claim_ids accepted as-is.

### claim_assessments  (Level 2 maths, one row per claim; D5.2)
| column   | type    | notes                                                    |
| -------- | ------- | -------------------------------------------------------- |
| claim_id | TEXT PK | → claims                                                 |
| payload  | TEXT    | JSON: rules R1–R8, per-line depreciation, gross, deductible, IDV cap, zero-dep reason, NCB stake, flag reasons |

### notifications  (outbox; B4/D5.10)
| column     | type    | notes                                                        |
| ---------- | ------- | ------------------------------------------------------------ |
| id         | INTEGER PK AUTOINCREMENT |                                  |
| claim_id   | TEXT FK | → claims                                                     |
| created_at | TEXT    | IST, no suffix                                               |
| recipient  | TEXT    | CUSTOMER / OPS                                               |
| template   | TEXT    | ACK, DOCS_MISSING, APPROVED, NCB_ADVISORY, REMINDER, AUTO_CLOSED, SLA_BREACH, REJECTED, SETTLED |
| body       | TEXT    | plain-language text; nothing is actually sent                |

### claim_checks  (ops verification of the three declarations; D7.5)
| column     | type    | notes                                                        |
| ---------- | ------- | ------------------------------------------------------------ |
| claim_id   | TEXT FK | → claims                                                     |
| check_type | TEXT    | LICENCE / ALCOHOL / COMMERCIAL, PRIMARY KEY with claim_id    |
| status     | TEXT    | PENDING / VERIFIED / ISSUE (a missing row means PENDING)      |
| note       | TEXT    | optional ops note, shown to the customer                     |
| updated_at | TEXT    | IST, no suffix                                               |

Reset deletes these rows; seed claims therefore start PENDING. The engine's R2
decision is unchanged and still reads the customer's declared answers (D7.5).

## Level 2 (built 2026-12-12)
- `claims.status`, `estimated_payable_inr` and `triage_reason` are written by
  `engine.triage()` on filing; seed claims keep their fixture values (D5.3).
- `POST /api/admin/run-sla` mutates `reminders_sent` / `last_reminder_at` and can
  set AUTO_CLOSED (B5).
- Reminder counters reset when a claim leaves DOCS_PENDING (D5.11).
- Customer NCB decisions use `POST /api/claims/{id}/decision` (D5.13).

## Not in this phase
- Level 3 agent (needs PO go-ahead).
- Deferred ops surfaces DF.2 (outbox visibility); DF.1/DF.3 and the customer L2
  panels are next-session work (D5.14/D5.15). The tables and endpoints they need
  already exist.
- The filing location (D7.1) is not stored on a claim; only `garage_id` is.
