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

## Entry: log in by name (D6.1 — supersedes D2.4/D2.8/D2.9)

The customer types her **name** (normalised: case and extra spaces ignored). The
app then shows every policy she holds:

1. `GET /api/customers?name=` returns the customer, all their policies and all
   their claims in one payload (D6.6). There is no password: the UI says "Demo
   login — no password" (D6.2). Same first name = same customer (D6.4).
2. After login the header carries a **"Your car" dropdown** listing every
   policy by car model, registration and policy number, with "policy ended"
   appended when expired (D6.5/D6.8). Selecting a car swaps the dashboard below
   it — a card portfolio screen does not exist.
3. The dashboard is the existing one, per selected car (D6.10):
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
4. "Switch customer" clears the name, the selected policy and any filing draft,
   and returns to the login screen. Refreshing keeps the customer and car
   (localStorage; D6.3). Switching car mid-draft also clears the draft (D6.9).

## Filing: 5 screens, one visible at a time, mobile-friendly

### Entry
- The File/Track choice is gone (D2.4 superseded): filing starts from the
  selected car's **File a new claim** button; tracking is opening a claim card.

### Step 1 — "Your car" (already known from the selected policy — D6.5)
- The dropdown selection identifies the policy; step 1 confirms it back:
  name, car, reg no, policy dates. The cascade starts from this known context,
  no re-entry of the reg number.

### Step 2 — "What happened?"
- Claim type dropdown: Accident / Theft / Flood / Broken glass.
- Incident date: date picker (defaults to today, cannot be future — policy-active check happens in Level 2).
- Description: one free-text box, "tell us in your own words".
- **Choosing Theft changes the routing (D7.4):** Continue jumps straight to the
  payout screen (step 5), skipping the garage and documents steps. The four theft
  documents and the three declarations are collected on that screen. The progress
  bar marks steps 3 and 4 as skipped, and Cause is set to `theft` automatically.

### Step 3 — "Where is the car being repaired?" (location first — D7.1)
- **Location dropdown** first: the customer picks the city they are in. Options are
  the cities that actually have garages (derived from `GET /api/garages`), and the
  draft's city defaults to the policy's city when it has garages.
- Garage **dropdown** below it shows **only garages in the chosen city**. Changing
  the location rebuilds the list and auto-selects that city's first garage. The old
  registration-state → city mapping and "own city first" sort are removed (D1.2
  superseded).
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

### Step 4 — "What documents do you have?" + "What's being repaired?"  (skipped for theft — D7.4)
- Documents are **contextual to the claim type** — only the documents that claim
  type requires are listed (mirrors engine B1, D7.2):
  - Accident: RC · Driving licence · Repair estimate · Photos
  - Theft: RC · Driving licence · FIR copy · Both car keys
  - Flood / Broken glass: RC · Photos · Repair estimate
- Every document has a **one-line explanation**. The driving-licence line is
  contextual: "The licence of the person who was driving at the time of the
  incident" (accident/flood/glass) vs "…when the car was taken" (theft).
  Changing the claim type rebuilds the list and drops selections that no longer
  apply.
- Estimate: rows of *part name* + *part type dropdown*
  (Metal / Plastic / Glass / Fibreglass / Paint / Labour) + *amount (₹)*,
  with an "add another part" button. The garage can add lines later.
- **Theft claims: no estimate step.** Payout for theft is fixed (IDV − ₹1,000),
  so the customer never itemizes. The UI says the amount is only the basis for
  the check and that **money is released only after the claims team verifies the
  theft** (D7.3); internally one `total` line is stored so Level 2 and the API
  shape still work. (D1.3) Because theft skips steps 3–4 (D7.4), the payout screen
  also carries the four theft document checkboxes (RC, licence, FIR, both keys)
  and the three declarations.

### After submit
- Confirmation screen: generated claim ID, what happens next, and the list of
  missing documents (computed per claim type, each with its one-line reason),
  plus a payout estimate in plain language.
- **Theft claims** additionally show a verification panel: the police report,
  both keys and vehicle details are checked by ops before any payout, and the
  figure is an estimate, not a promise (D7.3). The engine routes a fully
  documented theft claim to `SENIOR_REVIEW` (R4), so the customer sees "A senior
  reviewer is on it" immediately after filing.

### Tracking screen (opened by clicking a claim card on the dashboard)
- Active and finished claims both open the same tracking screen; the Finished
  tab's entries show their money state (paid / not paid / yet to pay).
- Current status in plain words + payout estimate at top; a fixed-order
  "what happens next" roadmap of remaining steps (empty for finished claims);
  then the event history as a vertical timeline (same events table ops reads).
- **If DOCS_PENDING:** the missing documents show prominently as a "we still
  need from you" panel — the one actionable thing that unblocks the payout. (D2.7)
- **Checks by our team (D7.5):** a panel lists the three declarations the customer
  made — driving licence, alcohol/drugs, commercial use — with the ops-verified
  state: "Being checked by our team", "Verified by our team", or "We found an
  issue" plus the ops note. It refreshes with the rest of the tracking screen.

## Decision index
- D1.1 Typed policy lookup over dropdown — realism; brief requires number + reg.
- D1.2 Garage ordering from reg-plate state code → city mapping — user's call;
  first results from the customer's city, rest in any order.
  **Superseded by D7.1** (customer picks the city explicitly; only that city's
  garages are shown).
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
  **Superseded by D6.1/D6.5:** name login lands on the dashboard; filing starts
  from "File a new claim" and tracking from a claim card.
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
  **Superseded by D6.1** (identification is by holder first name).
- D2.9 The plate comes first (step 0), before any File/Track choice. After
  validation the customer lands on **one dashboard**: car + policy summary,
  in-progress claims as compact cards (stage progress bar, plain-words stage,
  minimal info; click for the full tracking screen), and a File-a-claim button.
  No abstract menu — the customer sees their actual situation and acts on it.
  **Superseded by D6.1/D6.5:** the dashboard is reached after name login and is
  scoped by the header car dropdown; there is no plate step.
- D2.10 The dashboard's claim list has two tabs: **Active** (pending/in review)
  and **Finished** (settled/rejected/auto-closed), finished entries showing
  paid / not paid / yet-to-pay state.
- D2.11 Expired or inactive policy blocks filing at entry with a plain-words
  reason (M-7 surfaced as UX) — the customer never spends time on a claim that
  triage would reject via R1.

## Login + car selector (D6.x, 2026-12-12)

Full record: `.plans/name-login-plan.md`. These supersede D2.4, D2.8 and D2.9.

- D6.1 Login is by **holder first name**; the plate screen is removed from the UI.
  `GET /api/policies?reg_no=` remains for the API/tests but is unused by the app.
- D6.2 Name-only login is **demo-labelled**; there is no password, token or
  customer table. The name is a lookup key.
- D6.3 `claimdesk.name` and `claimdesk.policy_no` in localStorage; refresh keeps
  the session, "Switch customer" clears both.
- D6.4 Name matching ignores case and extra spaces; same name = same customer.
- D6.5 The policy-card portfolio was dropped: after login a **"Your car"
  dropdown** in the header lists every car/policy and switches the dashboard below.
- D6.6 `GET /api/customers?name=` returns `{customer, today, policies[], claims[]}`
  in one call; policies active first, then policy number.
- D6.7 Two seed policies added to the vendored kit data: MP-1013 (Neha, Hyundai
  Venue, active, no claims) and MP-1014 (Priyanka, Maruti Swift, expired, no
  claims). 14 policies total.
- D6.8 Expired cars appear in the dropdown marked "policy ended" and are
  selectable for tracking; filing stays blocked (D2.11).
- D6.9 Switching car or customer clears any filing draft.
- D6.10 The existing dashboard, filing cascade, tracking and expired block are
  reused per selected car; only the login screen, header dropdown and
  switch-customer action are new.

## Location-led garages, contextual documents, theft verification (D7.x, 2026-12-12)

- **D7.1 LOCATION FIRST (supersedes D1.2)** — step 3 asks the customer's city in a
  dropdown, sourced from the cities that have garages. The garage dropdown then
  lists only garages in that city; changing the city rebuilds the list and picks
  its first garage. The registration-state→city mapping, the "own city first"
  sort and the implicit plate-derived city are removed. The draft stores
  `location`.
- **D7.2 CONTEXTUAL DOCUMENTS** — step 4 shows only the documents the selected
  claim type requires (the same B1 sets engine R3 checks): accident = RC +
  licence + repair estimate + photos; theft = RC + licence + FIR + both keys;
  flood/glass = RC + photos + repair estimate. Each document carries a one-line
  explanation; the licence line says *who was driving at the time* (and "when the
  car was taken" for theft). Changing the claim type re-renders the list and
  drops selections that no longer apply.
- **D7.3 THEFT IS VERIFIED, NOT AUTO-PAID** — the engine already sends a fully
  documented theft claim to `SENIOR_REVIEW` (R4); the UI now states this
  explicitly. The theft note, confirmation screen and tracking screen all say the
  amount is an estimate and **money is released only after ops verify** the FIR,
  both keys and the vehicle. The done screen shows the verification panel and the
  tracking payout caption reads "paid only after our claims team verifies the
  theft".
- **D7.4 THEFT SKIPS TO THE PAYOUT SCREEN** — choosing Theft and continuing from
  step 2 lands directly on step 5, skipping the garage and documents steps. That
  screen carries the theft documents, the declarations, the IDV payout and the
  verification note. Steps 3–4 are shown as skipped in the progress bar. The
  claim still needs a `garage_id` for the API/schema, so the app silently uses a
  garage in the policy's city (no repair is implied); Cause is set to `theft`.
