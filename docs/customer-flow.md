# Customer input flow — ClaimDesk (decided 2026-12-12)

Source of truth for what the customer enters when filing a claim, in human terms.
Technical JSON names stay in the API/database; the UI speaks plain language.

## Flow shape: a cascade (D2.0)

- **One HTML file, one step visible at a time.** The customer never sees a long
  scrolling form; each screen holds only a few closely related things, and the next
  part of the pipeline appears only when the current one is completed.
- **Draft state lives in browser localStorage** (D2.2): every step's answers are
  saved as the customer proceeds; survives refresh, back-navigation and accidental
  tab close; never leaves the browser until final submit; cleared after submission.

## Entry: the number plate first (D2.9)

The plate is **step 0 for the whole app**, before any File/Track choice:

1. Customer enters the vehicle registration number (normalized: case, spaces,
   dashes ignored). Reg → policy(s) automatically (the policy belongs to the
   vehicle — D2.8).
2. On match: **one dashboard screen** (not an abstract menu) showing:
   - "Your car + policy" summary (holder name, make/model, policy dates, active or not).
   - **Claims currently in progress** — compact cards: a progress-bar-style stage
     indicator, the current stage in plain words, minimal info. Clicking a card
     opens the full tracking screen (below).
   - **File a new claim** button.
   - The claims list has **two tabs: Active / Finished**. Finished claims show
     their money state — paid / not paid / yet to pay. (D2.10)
   - **Expired/inactive policy → filing is blocked at entry** with a plain-words
     reason ("Your policy ended on 27 Nov 2026 — claims can only be filed for
     incidents during the policy period"). The M-7 rule surfaced as UX, so the
     customer never files a doomed claim. (D2.11)

## Filing: 5 screens, one visible at a time, mobile-friendly

### Entry — "How can we help?"
- Two options: **File a claim** → enters the 5-step cascade below.
  **Track a claim** → the tracking flow (see next section). (D2.4)

### Step 1 — "Your car" (already known from the plate — D2.9)
- The plate entered at entry identifies the policy; step 1 confirms it back:
  name, car, reg no, policy dates. The cascade starts from this known context,
  no re-entry of the reg number.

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

### Tracking screen (opened by clicking a claim card on the dashboard)
- Active and finished claims both open the same tracking screen; the Finished
  tab's entries show their money state (paid / not paid / yet to pay).
- Current status in plain words + payout estimate at top; a fixed-order
  "what happens next" roadmap of remaining steps (empty for finished claims);
  then the event history as a vertical timeline (same events table ops reads).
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
- D2.9 The plate comes first (step 0), before any File/Track choice. After
  validation the customer lands on **one dashboard**: car + policy summary,
  in-progress claims as compact cards (stage progress bar, plain-words stage,
  minimal info; click for the full tracking screen), and a File-a-claim button.
  No abstract menu — the customer sees their actual situation and acts on it.
- D2.10 The dashboard's claim list has two tabs: **Active** (pending/in review)
  and **Finished** (settled/rejected/auto-closed), finished entries showing
  paid / not paid / yet-to-pay state.
- D2.11 Expired or inactive policy blocks filing at entry with a plain-words
  reason (M-7 surfaced as UX) — the customer never spends time on a claim that
  triage would reject via R1.
