# Customer input flow — ClaimDesk (decided 2026-12-12)

Source of truth for what the customer enters when filing a claim, in human terms.
Technical JSON names stay in the API/database; the UI speaks plain language.

## Flow shape: a cascade (D2.0)

- **One HTML file, one step visible at a time.** The customer never sees a long
  scrolling form; each screen holds only a few closely related things, and the next
  part of the pipeline appears only when the current one is completed.
- **5 steps** (below). Progress bar at the top: past steps clickable to jump back
  and edit, future steps visible but not clickable. (D2.3)
- **Draft state lives in browser localStorage** (D2.2): every step's answers are
  saved as the customer proceeds; survives refresh, back-navigation and accidental
  tab close; never leaves the browser until final submit; cleared after submission.

## Steps: 5 screens, one visible at a time, mobile-friendly

### Entry — "How can we help?"
- Two options: **File a claim** → enters the 5-step cascade below.
  **Track a claim** → the tracking flow (see next section). (D2.4)

### Step 1 — "Find your policy"  → now "Your car" (revised, D2.8)
- Customer **types only the vehicle registration number** — the vehicle has the
  policy, not the customer (user insight). Reg → policy → claims automatically.
- Input normalized (case-insensitive, spaces/dashes ignored) so formatting typos
  don't fail the lookup.
- On match, greet: name, car, reg no. If a reg ever maps to multiple policy years,
  show a policy picker (never happens in the seed data; graceful fallback only).
- **Decision (supersedes D1.1's two-field lookup):** reg-only, everywhere.
  Rejected: policy number + reg (brief's literal wording) — the reg is on the car
  itself, one field beats two on a bad day; policy number is kept available but
  never demanded.

### Step 2 — "What happened?"
- Claim type dropdown: Accident / Theft / Flood / Broken glass.
- Incident date: date picker (defaults to today, cannot be future — policy-active check happens in Level 2).
- Description: one free-text box, "tell us in your own words".

### Step 3 — "Where is the car being repaired?"
- Garage **dropdown**, ordered by the customer's city first, then the rest in any order.
  The customer's city is **derived from the vehicle registration state code**
  (KA→Bengaluru, MH→Pune, TS→Hyderabad, TN→Chennai, DL→Delhi, WB→Kolkata,
  RJ→Jaipur, GJ→Ahmedabad, KL→Kochi), not from a typed city field. (D1.2)
- Each garage entry shows name + city + a **Cashless** badge when network: true
  (teaches the customer what "network" means at the moment of choice).
- Declarations merged into this step as three plain-language confirmations (D1.5):
  - "I had a valid driving licence at the time"
  - "No alcohol or drugs were involved"
  - "The car was not being used commercially (taxi/delivery)"
- Cause-of-damage dropdown, 6 plain-language options (D1.4):
  Collision/crash · Fire · Flood/waterlogging · Theft · Broken glass ·
  **Mechanical or electrical failure** (kept because it's a policy exclusion, M-6;
  practice claim PC-6 depends on it).

### Step 4 — "What documents do you have?" + "What's being repaired?"
- Documents: checkboxes with human labels:
  Registration certificate (RC) · Driving licence · Repair estimate · Photos ·
  FIR copy · Both car keys.
- Estimate: rows of *part name* + *part type dropdown*
  (Metal / Plastic / Glass / Fibreglass / Paint / Labour) + *amount (₹)*,
  with an "add another part" button. The garage can add lines later.
- **Theft claims: no estimate step.** Payout for theft is fixed (IDV − ₹1,000),
  so the customer never itemizes. The UI shows a plain-language note instead;
  internally one `total` line is stored so Level 2 and the API shape still work. (D1.3)

### After submit
- Confirmation screen: generated claim ID, what happens next, and the list of
  missing documents (computed per claim type), plus a payout estimate in plain language.

### Track claim flow (from the entry screen)
- **Finding the claim:** customer enters the vehicle registration number — one
  field, same identification as filing (D2.8). We list all claims on that
  vehicle's policy, newest first; customer picks one.
- **Tracking screen:** current status in plain words + payout estimate at top;
  a fixed-order "what happens next" roadmap of remaining steps; then the event
  history as a vertical timeline (same events table ops reads). (D2.6)
- **If DOCS_PENDING:** the missing documents show prominently as a "we still
  need from you" panel — the one actionable thing that unblocks the payout. (D2.7)

## Decision index
- D1.1 Typed policy lookup over dropdown — realism; brief requires number + reg.
- D1.2 Garage ordering from reg-plate state code → city mapping — user's call;
  first results from the customer's city, rest in any order.
- D1.3 Hide estimate for theft — fixed payout rule; internal `total` line keeps API shape.
- D1.4 Six causes including mechanical failure — honest UI; exclusion M-6 must be reachable.
- D1.5 Declarations merged into garage step — one screen fewer, less context-switching.

## Cascade decisions (round 2)
- D2.0 Single HTML file, one step visible at a time — user's call. The cascade is
  experienced as a flow of screens, not a scrolling form; technically one file.
- D2.1 Five steps: find policy → what happened → car + garage (+declarations, cause)
  → documents → estimate. Documents and estimate stay separate pages.
- D2.2 Draft persisted in browser localStorage between steps; cleared on submit.
  Rejected: URL params (ugly, leaks into history, lost on refresh without extra
  storage anyway); backend draft claim (endpoints the judges' contract never asks
  for — extra surface at freeze).
- D2.3 Clickable progress bar: past steps jump back, future steps locked.
- D2.4 Entry screen with two choices — File a claim / Track a claim — before the
  cascade starts. The brief requires both flows in the customer app.
- D2.5 Tracking identifies the customer by policy number + reg, lists their claims,
  newest first — people lose claim IDs, not policy numbers; multi-claim customers
  (MP-1008 has 2) see everything at once.
- D2.6 Tracking screen = plain-words status + payout estimate, "what happens next"
  roadmap, event timeline. Brief explicitly demands "what happens next".
- D2.7 Missing documents get a prominent panel when DOCS_PENDING — it's the
  customer's main actionable item.
- D2.8 Identification is the vehicle reg number only, in both File and Track
  (supersedes D1.1's policy-number+reg entry). Reason: the policy belongs to the
  vehicle, not the customer — the reg is on the car, one field beats two.
  Input normalized for typos; multi-policy fallback is a picker, if ever needed.
