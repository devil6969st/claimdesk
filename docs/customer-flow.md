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

### Step 1 — "Find your policy"
- Customer **types** policy number + vehicle registration number (brief requires both as identification).
- Instant validation against the policies table; on match, greet: name, car, reg no.
- Wrong/missing fields → inline error, customer never sees a raw JSON error.
- **Decision:** typed lookup with validation, not a dropdown of all policies.
  A real insurer can't list every policy in a dropdown; the brief's Level 1 bar is
  "does it feel like a real product". (D1.1)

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
