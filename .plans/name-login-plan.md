# Customer Login + Car Selector — Decision Record

Status: APPROVED 2026-12-12. Supersedes parts of `docs/customer-flow.md` (D2.4, D2.8, D2.9).

## 1. Project definition

**What it is:** the customer identifies herself by name; the app then shows every policy
she holds through a "Your car" dropdown, and selecting a car opens that car's existing
claims workspace (policy card, Active/Finished tabs, File a claim, tracking).

**What it is not:** not authentication (no password, token or customer table), not a new
ops experience, not a richer claim-card redesign, and not the separate portfolio-card
screen from the first round.

## 2. Decision log

### D6.1 — Name-only demo login replaces plate-first entry
- **Chosen:** the customer types a name; the server looks up policies by holder first name
  and returns them all. The plate screen is removed from the customer app.
  `GET /api/policies?reg_no=` stays available but unused by the UI. This supersedes
  D2.8/D2.9 (plate-first, reg-only) and D2.4 (File/Track choice).
- **Rejected:** keeping both entry paths (two front doors); name + registration
  (reintroduces the removed identifier).
- **Source:** USER CHOICE.

### D6.2 — Name-only login is explicitly demo-labelled
- **Chosen:** no password, token or session cookie; the UI says it's a demo login. The name
  is a lookup key, not a security boundary.
- **Rejected:** first + last name (needs data/API changes, still not auth); name + policy
  number (friction).
- **Source:** USER CHOICE.

### D6.3 — Session kept in localStorage
- **Chosen:** `claimdesk.name` and the selected `claimdesk.policy_no` survive refresh.
  "Switch customer" clears both and returns to the login screen.
- **Rejected:** sessionStorage (loses state on refresh); server session (no auth
  infrastructure).
- **Source:** AGENT DEFAULT.

### D6.4 — Same normalised first name = same customer
- **Chosen:** name matching ignores case and extra spaces; all policies with that holder
  share one login. Today no name repeats; this rule keeps one field. Documented as a demo
  limitation.
- **Rejected:** disambiguation picker; requiring last names.
- **Source:** USER CHOICE.

### D6.5 — A car dropdown replaces the policy-card portfolio
- **Chosen:** after login, one screen: header greeting + "Switch customer" + a "Your car"
  `<select>` listing every car/policy, and below it the selected car's existing dashboard.
  Selecting another car re-renders the same screen. The separate portfolio screen and
  policy cards are dropped.
- **Rejected:** cards → workspace; cards plus a switching dropdown; a separate selection
  screen with Continue.
- **Source:** USER CHOICE after a flagged conflict with the earlier card decision.

### D6.6 — One portfolio endpoint
- **Chosen:** new `GET /api/customers?name=Neha` returns
  `{customer, today, policies: [{policy, active}], claims: [...]}`. Policies ordered active
  first, then policy number. 404 with a plain message when the name matches nothing. Claims
  are the customer's, newest first. Existing endpoints and the ops app are untouched.
- **Rejected:** `GET /api/policies?holder=` + N claim calls; a holder filter on both old
  endpoints.
- **Source:** USER CHOICE.

### D6.7 — Two extra seeded policies, one active and one expired
- **Chosen:** added to `backend/data/policies.json` (seed remains exactly reproducible):
  - `MP-1013` — Neha, Hyundai Venue, `KA-03-NB-8801`, first reg 2025-11-15, IDV ₹8,50,000,
    2026-09-01 → 2027-08-31, zero-dep true, NCB 20%, base OD ₹17,000. **Active**, no claims
    (empty-workspace demo).
  - `MP-1014` — Priyanka, Maruti Swift, `WB-06-AB-3344`, first reg 2019-03-12, IDV
    ₹3,50,000, 2025-10-01 → 2026-09-30, zero-dep false, NCB 35%, base OD ₹7,500. **Expired**,
    no claims (blocked-filing demo).
- **Rejected:** a customers table with last names and a customer_id (correct long-term, too
  big for the hour); leaving one policy per holder (feature invisible).
- **Source:** USER CHOICE; exact vehicles/values AGENT DEFAULT.

### D6.8 — All policies shown, expired included
- **Chosen:** expired cars appear in the dropdown with an "Expired" marker and remain
  selectable; their dashboard shows "Policy ended" and no filing CTA (D2.11 reused).
- **Rejected:** active only; hidden expired section.
- **Source:** USER CHOICE.

### D6.9 — Draft cleared on switch
- **Chosen:** changing the selected car or switching customer clears any in-progress filing
  draft, so a half-filled claim cannot be submitted against the wrong vehicle.
- **Rejected:** per-policy drafts; a warning modal.
- **Source:** USER CHOICE.

### D6.10 — Workspace reuses the existing dashboard
- **Chosen:** the current policy card, Active/Finished tabs, File-a-claim button, claim
  cards, tracking screen, filing cascade and expired block are reused per selected car. The
  only new UI is the login screen, the header dropdown and a switch-customer action.
- **Rejected:** rebuilding the dashboard for this feature; a richer claim-card layout on the
  selector.
- **Source:** AGENT DEFAULT.

### D6.11 — Under-one-hour cut
- **Chosen:** seed data + portfolio endpoint + login screen + dropdown + wiring + docs +
  browser regression in that order. If time runs out, the fallback is login + endpoint +
  dropdown with no extra polish.
- **Source:** USER CHOICE.

### Defaults (AGENT DEFAULT)
- Name input is trimmed, whitespace-collapsed, case-insensitive.
- Login screen shows 2 sample names ("Neha", "Priyanka") like the old sample plates.
- If a customer has one car, the dropdown is preselected and the screen goes straight to its
  dashboard.
- Dropdown labels: "Maruti Baleno · KA-03-LM-4321 · MP-1006" plus an "Expired" suffix when
  relevant.
- API response reuses the existing `GET /api/policies` item shape: `{policy: {...}, active: bool}`.
- Claims are grouped client-side by `policy_no`; no per-policy claim-count fields in the API.
- The new policies are ClaimDesk additions to the vendored kit data; docs note this.
- No pagination or search on the dropdown (12–14 policies total).
- Ops, the claim API, the engine, outbox and SLA are untouched.

## 3. Data contracts

```
GET /api/customers?name=Neha
200 {
  "customer": {"name": "Neha"},
  "today": "2026-12-12",
  "policies": [
    {"policy": { ...same shape as GET /api/policies... }, "active": true},
    {"policy": {...}, "active": true}
  ],
  "claims": [ { ...same shape as GET /api/claims items... } ]
}
404 {"detail": "No policies found for that name."}
```

UI states: login → (error | dashboard). Dashboard header: greeting, switch customer, car
`<select>`. Below: existing dashboard for the selected policy. Empty claims → existing empty
state. Expired → existing ended block.

## 4. Build plan (~55 min)

| Step | Time | Exit |
|---|---|---|
| Seed two policies; restart/reset; verify counts 14 | 5 min | `GET /api/customers?name=Neha` returns 2, Priyanka 2, Rohit 1 |
| db + main: name lookup, portfolio join, endpoint | 10 min | contract shape above; 404 for unknown |
| Customer app: login screen, localStorage session, header dropdown, selection wiring, remove plate/choice screens | 20 min | all three personas render correctly |
| Draft clearing + file/track flows against selected policy | 5 min | file on new Venue appears in ops; tracking works |
| Browser regression + `check_practice.py` 7/7 + ops smoke | 10 min | no console errors; L1/L2 intact |
| Docs (D6.x, customer-flow, architecture, schema note, HANDOFF, README) + commit | 5 min | record matches code |

## 5. Verification checklist
- `neha` (lowercase) → 2 active cars, Baleno selected first, Venue shows empty claims.
- `Priyanka` → Creta active selected first; Swift expired; selecting Swift hides File and
  shows "Policy ended".
- `Rohit` → single expired car, preselected.
- Unknown name → plain error, no customer list.
- File a claim on Neha's Venue → confirmation → appears in ops queue → status change visible
  on refresh.
- Switch customer mid-draft → draft gone; name screen shown.
- Refresh after login → same customer and car restored.
- `check_practice.py` 7/7; `GET /api/policies?reg_no=` unchanged; ops app unaffected.

## 6. Honest limitations
- Name-only "login" is not authentication; anyone knowing a first name can view that person's
  policies.
- Same first name merges two different people.
- No customer entity or last name in the data; grouping is by `holder_first_name`.
- The two new policies have no claims, so their workspaces only show the empty state.

## 7. Out of scope
- Passwords, OTP, sessions/tokens, account creation.
- Customers table / last names / cross-policy customer profile.
- Rich portfolio cards, analytics, policy documents.
- Ops-side customer search.

## 8. Left for build time (defaults)
- Exact sample names and copy → "Neha" / "Priyanka"; "Demo login — no password".
- `claimdesk.name` / `claimdesk.policy_no` localStorage keys.
- Claim grouping key → `policy_no`.
- Policy ordering → active first, then policy number ascending.
- New-policy `first_registration_date`/dates → as in D6.7.

## 9. Chronology
1. Ask restated; plate-first/reg-only conflict flagged; data has one policy per holder.
2. Round 1: replace plate entry, name-only demo login, cards → workspace, all policies incl.
   expired.
3. Round 2: seed two policies, one portfolio endpoint, policy+summary on cards, same name =
   same customer.
4. Round 3: one active + one expired seed, draft cleared on switch, under 1 hour; user
   proposed a car dropdown instead of File/Track choice.
5. Conflict with the card decision flagged; resolved: dropdown replaces cards, same screen as
   workspace.
