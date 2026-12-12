/* ============================================================
   ClaimDesk — ops app logic
   Queue + claim detail. Filters client-side; the backend owns
   status transitions and the audit trail.
   ============================================================ */

const API = "http://localhost:8000";

const STATUSES = [
  "MANUAL_REVIEW", "SENIOR_REVIEW", "REJECT_RECOMMENDED",
  "DOCS_PENDING", "CUSTOMER_CONFIRMATION_PENDING",
  "FAST_TRACK_APPROVED", "APPROVED", "SETTLED", "REJECTED", "AUTO_CLOSED",
];

const STATUS_LABEL = {
  MANUAL_REVIEW: "Manual review",
  SENIOR_REVIEW: "Senior review",
  REJECT_RECOMMENDED: "Reject recommended",
  DOCS_PENDING: "Docs pending",
  CUSTOMER_CONFIRMATION_PENDING: "Awaiting customer",
  FAST_TRACK_APPROVED: "Fast-track approved",
  APPROVED: "Approved",
  SETTLED: "Settled",
  REJECTED: "Rejected",
  AUTO_CLOSED: "Auto-closed",
};

const STATUS_TONE = {
  MANUAL_REVIEW: "brand",
  SENIOR_REVIEW: "brand",
  REJECT_RECOMMENDED: "danger",
  DOCS_PENDING: "warn",
  CUSTOMER_CONFIRMATION_PENDING: "warn",
  FAST_TRACK_APPROVED: "success",
  APPROVED: "success",
  SETTLED: "success",
  REJECTED: "danger",
  AUTO_CLOSED: "muted",
};

const OWNERSHIP = {
  ops: new Set(["MANUAL_REVIEW", "SENIOR_REVIEW", "REJECT_RECOMMENDED"]),
  customer: new Set(["DOCS_PENDING", "CUSTOMER_CONFIRMATION_PENDING"]),
};

const TERMINAL = new Set(["SETTLED", "REJECTED", "AUTO_CLOSED"]);

const FLAGS = [
  "EARLY_CLAIM", "LATE_INTIMATION", "DUPLICATE_SUSPECTED", "TOTAL_LOSS_CANDIDATE",
  "HIGH_VALUE", "ZERO_DEP_EXHAUSTED", "NCB_ADVISORY", "POLICY_INACTIVE", "EXCLUSION",
];

const FLAG_HELP = {
  EARLY_CLAIM: "Incident within 15 days of the policy start.",
  LATE_INTIMATION: "Reported more than 7 days after the incident.",
  DUPLICATE_SUSPECTED: "Another live claim on this policy within 3 days.",
  TOTAL_LOSS_CANDIDATE: "Gross estimate is more than 75% of IDV.",
  HIGH_VALUE: "Estimated payout above ₹1,00,000.",
  ZERO_DEP_EXHAUSTED: "Zero-dep already used on 2 approved claims this policy year.",
  NCB_ADVISORY: "Payout is less than the no-claim bonus at stake.",
  POLICY_INACTIVE: "Policy wasn't active on the incident date.",
  EXCLUSION: "An exclusion under M-6 applies.",
};

const CLAIM_TYPES = [
  ["accident", "Accident"],
  ["theft", "Theft"],
  ["flood", "Flood"],
  ["glass", "Broken glass"],
];

const TYPE_LABEL = Object.fromEntries(CLAIM_TYPES);
const PART_LABEL = {
  metal: "Metal", plastic: "Plastic", rubber: "Rubber", glass: "Glass",
  fibreglass: "Fibreglass", paint: "Paint", labour: "Labour", total: "Total",
};

const DOC_LABEL = {
  RC: "Registration certificate",
  DRIVING_LICENCE: "Driving licence",
  REPAIR_ESTIMATE: "Repair estimate",
  PHOTOS: "Photos",
  FIR: "FIR copy",
  BOTH_KEYS: "Both car keys",
};

const CHECK_STATUS_LABEL = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  ISSUE: "Issue found",
};

const CHECK_STATUS_OPTIONS = [
  ["PENDING", "Pending"],
  ["VERIFIED", "Verified"],
  ["ISSUE", "Issue found"],
];

const EVENT_LABEL = {
  CLAIM_FILED: "Claim filed",
  STATUS_CHANGED: "Status changed",
  NOTE_ADDED: "Note added",
  DOCS_MISSING: "Missing documents requested",
  TRIAGED: "Engine triaged",
  REMINDER_SENT: "Reminder sent",
  AUTO_CLOSED: "Auto-closed",
  SLA_BREACH: "SLA breach alert",
  DECLARATION_CHECKED: "Declaration checked",
};

const state = {
  claims: [],
  detail: null,
  filters: {
    ownership: "ops",
    statuses: new Set(),
    type: "",
    flags: new Set(),
    search: "",
  },
};

/* ---------- helpers ---------- */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function money(value) {
  if (value == null || value === "") return "—";
  return "₹" + Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function parseDate(iso) {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function parseStamp(iso) {
  if (!iso) return null;
  const [datePart, timePart = "00:00:00"] = String(iso).split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [h, mi, s] = timePart.split(":").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, h || 0, mi || 0, s || 0);
}

function dateLong(iso) {
  const d = parseDate(iso);
  return d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
}

function dateTime(iso) {
  const d = parseStamp(iso);
  if (!d) return "—";
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, ` +
    d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

function statusPill(status) {
  return `<span class="pill pill-${STATUS_TONE[status] || "muted"}">${esc(STATUS_LABEL[status] || status)}</span>`;
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.remove("hidden");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => el.classList.add("hidden"), 3200);
}

/* ---------- API ---------- */

async function api(path, options = {}) {
  const { method = "GET", body } = options;
  const res = await fetch(API + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    let message = data.detail || `Request failed (${res.status})`;
    if (Array.isArray(message)) message = message.map((m) => m.msg || String(m)).join("; ");
    throw new Error(message);
  }
  return data;
}

function setOffline(isOffline) {
  $("#offline").classList.toggle("hidden", !isOffline);
}

/* ---------- queue ---------- */

async function loadClaims(showErrors = true) {
  try {
    const data = await api("/api/claims");
    state.claims = data.claims || [];
    setOffline(false);
    renderQueue();
    const now = new Date();
    $("#last-sync").textContent = `Updated ${now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}`;
    return true;
  } catch (err) {
    if (showErrors) {
      setOffline(true);
      toast(err.message);
    }
    return false;
  }
}

function filteredClaims() {
  const f = state.filters;
  const search = f.search.trim().toLowerCase();
  return state.claims.filter((claim) => {
    if (f.ownership !== "all") {
      const set = OWNERSHIP[f.ownership];
      if (set && !set.has(claim.status)) return false;
    }
    if (f.statuses.size && !f.statuses.has(claim.status)) return false;
    if (f.type && claim.claim_type !== f.type) return false;
    if (f.flags.size && !(claim.flags || []).some((flag) => f.flags.has(flag))) return false;
    if (search) {
      const haystack = [
        claim.claim_id, claim.reg_no, claim.policy_no, claim.make_model,
        claim.holder_first_name, claim.garage_name, claim.status,
      ].join(" ").toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  }).sort((a, b) => String(a.reported_at).localeCompare(String(b.reported_at)));
}

function renderQueue() {
  const claims = filteredClaims();
  const body = $("#queue-body");
  const empty = $("#queue-empty");

  const ownLabel = { ops: "waiting on ops", customer: "waiting on customer", all: "in the queue" }[state.filters.ownership];
  $("#queue-count").textContent =
    `${claims.length} of ${state.claims.length} claims ${ownLabel} · oldest first`;

  if (!claims.length) {
    body.innerHTML = "";
    empty.classList.remove("hidden");
    $("#queue-table").classList.add("hidden");
    empty.innerHTML = `<strong>No claims match</strong>Try a different ownership tab or clear the filters.`;
    return;
  }
  empty.classList.add("hidden");
  $("#queue-table").classList.remove("hidden");

  body.innerHTML = claims.map((claim) => {
    const payout = claim.estimated_payable_inr ?? claim.approved_amount_inr;
    const flags = (claim.flags || []).length
      ? `<div class="cell-flags">${claim.flags.map((flag) =>
            `<span class="flag ${["EXCLUSION", "POLICY_INACTIVE", "DUPLICATE_SUSPECTED"].includes(flag) ? "danger" : ""}">${esc(flag)}</span>`
          ).join("")}</div>`
      : `<span class="muted">—</span>`;
    return `
      <tr tabindex="0" data-id="${esc(claim.claim_id)}"
          aria-label="${esc(claim.claim_id)}, ${esc(claim.make_model)}, ${esc(claim.reg_no)}, ${esc(STATUS_LABEL[claim.status] || claim.status)}, filed ${esc(dateLong(claim.reported_at))}">
        <td class="cell-id">${esc(claim.claim_id)}</td>
        <td class="cell-vehicle"><strong>${esc(claim.make_model)}</strong><span>${esc(claim.reg_no)}</span></td>
        <td>${esc(TYPE_LABEL[claim.claim_type] || claim.claim_type)}</td>
        <td>${esc(dateLong(claim.reported_at))}</td>
        <td>${statusPill(claim.status)}</td>
        <td>${flags}</td>
        <td class="num cell-payout">${payout == null ? '<span class="muted">—</span>' : money(payout)}</td>
      </tr>`;
  }).join("");
}

/* ---------- filter wiring ---------- */

function buildFilterOptions() {
  $("#status-options").innerHTML = STATUSES.map((status) => `
    <label><input type="checkbox" value="${status}"> ${esc(STATUS_LABEL[status] || status)}</label>`).join("");
  $("#flag-options").innerHTML = FLAGS.map((flag) => `
    <label><input type="checkbox" value="${flag}"> ${esc(flag)}</label>`).join("");
  $("#type-filter").innerHTML = `<option value="">All types</option>` +
    CLAIM_TYPES.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");

  $$("#status-options input").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) state.filters.statuses.add(input.value);
      else state.filters.statuses.delete(input.value);
      $("#status-count").textContent = state.filters.statuses.size || "";
      renderQueue();
    });
  });
  $$("#flag-options input").forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) state.filters.flags.add(input.value);
      else state.filters.flags.delete(input.value);
      $("#flag-count").textContent = state.filters.flags.size || "";
      renderQueue();
    });
  });
}

function wireQueue() {
  $$("#ownership button").forEach((button) => {
    button.addEventListener("click", () => {
      state.filters.ownership = button.dataset.own;
      $$("#ownership button").forEach((b) => b.classList.toggle("is-active", b === button));
      renderQueue();
    });
  });

  $("#search").addEventListener("input", () => {
    state.filters.search = $("#search").value;
    renderQueue();
  });

  $("#type-filter").addEventListener("change", () => {
    state.filters.type = $("#type-filter").value;
    renderQueue();
  });

  $("#clear-filters").addEventListener("click", () => {
    state.filters = { ownership: "ops", statuses: new Set(), type: "", flags: new Set(), search: "" };
    $$("#ownership button").forEach((b) => b.classList.toggle("is-active", b.dataset.own === "ops"));
    $$("#status-options input").forEach((input) => { input.checked = false; });
    $$("#flag-options input").forEach((input) => { input.checked = false; });
    $("#status-count").textContent = "";
    $("#flag-count").textContent = "";
    $("#search").value = "";
    $("#type-filter").value = "";
    renderQueue();
  });

  $("#queue-body").addEventListener("click", (event) => {
    const row = event.target.closest("tr[data-id]");
    if (row) openClaim(row.dataset.id);
  });
  $("#queue-body").addEventListener("keydown", (event) => {
    const row = event.target.closest("tr[data-id]");
    if (row && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openClaim(row.dataset.id);
    }
  });

  $("#refresh").addEventListener("click", async () => {
    await loadClaims();
    if (state.detail) openClaim(state.detail.claim.claim_id, true);
  });
  $("#retry").addEventListener("click", async () => {
    await loadClaims();
    if (state.detail) openClaim(state.detail.claim.claim_id, true);
  });

  $("#detail-back").addEventListener("click", () => {
    if (location.hash) location.hash = "";
    else route();
  });

  // Close open filter menus when clicking outside them.
  document.addEventListener("click", (event) => {
    $$("details.filter[open]").forEach((details) => {
      if (!details.contains(event.target)) details.removeAttribute("open");
    });
  });
}

/* ---------- routing ---------- */

function openClaim(claimId, keepScroll = false) {
  if (decodeURIComponent(location.hash.replace(/^#/, "")) === claimId) {
    showDetail(claimId, keepScroll);
  } else {
    location.hash = claimId;
  }
}

window.addEventListener("hashchange", () => {
  if (state.claims.length) route();
});

function route() {
  const claimId = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (claimId) showDetail(claimId);
  else showQueue();
}

function showQueue() {
  $("#queue-view").classList.remove("hidden");
  $("#detail-view").classList.add("hidden");
  state.detail = null;
  loadClaims();
  window.scrollTo({ top: 0, behavior: "auto" });
}

async function showDetail(claimId, keepScroll = false) {
  $("#queue-view").classList.add("hidden");
  $("#detail-view").classList.remove("hidden");
  if (!keepScroll) window.scrollTo({ top: 0, behavior: "auto" });
  try {
    const detail = await api(`/api/claims/${encodeURIComponent(claimId)}`);
    state.detail = detail;
    renderDetail(detail);
    setOffline(false);
  } catch (err) {
    toast(err.message);
    location.hash = "";
  }
}

/* ---------- detail ---------- */

function renderDetail(detail) {
  const claim = detail.claim;
  const policy = detail.policy;
  const garage = detail.garage;
  const flags = detail.flags || [];
  const missing = detail.missing_documents || [];
  const documents = detail.documents || [];
  const lines = detail.lines || [];
  const payout = claim.estimated_payable_inr ?? claim.approved_amount_inr;

  // Header
  $("#detail-head").innerHTML = `
    <div class="detail-head-card">
      <div class="detail-head-top">
        <div>
          <div class="detail-id-row">
            <span class="claim-id">${esc(claim.claim_id)}</span>
            ${statusPill(claim.status)}
            <span class="type-tag">${esc(TYPE_LABEL[claim.claim_type] || claim.claim_type)}</span>
          </div>
          <div class="detail-sub">
            ${esc(policy.holder_first_name)}'s ${esc(policy.vehicle.make_model)} ·
            <strong>${esc(policy.vehicle.reg_no)}</strong> · policy ${esc(policy.policy_no)}
          </div>
        </div>
        <div class="detail-payout">
          <span>${claim.status === "SETTLED" ? "Paid" : "Payout estimate"}</span>
          <strong>${payout == null ? "—" : money(payout)}</strong>
        </div>
      </div>
      <p class="engine-line ${claim.triage_reason ? "" : "placeholder"}">
        ${claim.triage_reason ? esc(claim.triage_reason) : "No automated assessment on this claim — it is waiting for a claims specialist."}
      </p>
      <div class="flag-row">
        ${flags.length ? flags.map((flag) =>
          `<span class="flag ${["EXCLUSION", "POLICY_INACTIVE", "DUPLICATE_SUSPECTED"].includes(flag) ? "danger" : ""}">${esc(flag)}</span>`
        ).join("") : ""}
      </div>
    </div>`;

  // Engine card
  $("#detail-engine").innerHTML = `
    <h3>What the engine decided <span class="muted">${flags.length} flag${flags.length === 1 ? "" : "s"}</span></h3>
    <p class="verdict ${claim.triage_reason ? "" : "placeholder"}">
      ${claim.triage_reason ? esc(claim.triage_reason) : "No engine output stored for this claim yet."}
    </p>
    ${flags.length ? `
      <ul class="flag-list">
        ${flags.map((flag) => `
          <li><span class="flag">${esc(flag)}</span><span class="desc">${esc(FLAG_HELP[flag] || "")}</span></li>`).join("")}
      </ul>` : `<p class="hint">No flags were raised on this claim.</p>`}
    <p class="hint">Payout basis: estimate lines after depreciation, less the ₹1,000 deductible, kept between ₹0 and the IDV.</p>`;

  // Documents card
  $("#detail-docs").innerHTML = `
    <h3>Documents <span class="muted">${documents.length} submitted · ${missing.length} missing</span></h3>
    ${documents.length || missing.length ? `
      <ul class="checklist">
        ${missing.map((doc) => `
          <li class="missing"><span class="tick">○</span>${esc(DOC_LABEL[doc] || doc)}<span class="state">Missing</span></li>`).join("")}
        ${documents.map((doc) => `
          <li class="ok"><span class="tick">✓</span>${esc(DOC_LABEL[doc] || doc)}<span class="state">Submitted</span></li>`).join("")}
      </ul>` : `<p class="hint">No documents recorded on this claim.</p>`}
    <p class="hint">Missing documents are based on the document checklist for this claim type.</p>`;

  // Declaration checks card (D7.5)
  const checks = detail.declaration_checks || [];
  const verified = checks.filter((check) => check.status === "VERIFIED").length;
  $("#detail-checks").innerHTML = `
    <h3>Declaration checks <span class="muted">${verified} of ${checks.length} verified</span></h3>
    <p class="hint">The customer declared these. Confirm each against the documents. The customer sees this result; it does not change the engine's decision.</p>
    <div class="check-rows">
      ${checks.map((check) => `
        <div class="check-row" data-check="${esc(check.check_type)}">
          <div class="check-copy">
            <strong>${esc(check.label)}</strong>
            <span class="check-state ${check.status.toLowerCase()}">${esc(CHECK_STATUS_LABEL[check.status] || check.status)}</span>
            ${check.note ? `<small>${esc(check.note)}</small>` : ""}
          </div>
          <div class="check-fields">
            <select data-field="status">
              ${CHECK_STATUS_OPTIONS.map(([value, label]) =>
                `<option value="${value}" ${check.status === value ? "selected" : ""}>${label}</option>`).join("")}
            </select>
            <input data-field="note" placeholder="Note (optional)" value="${esc(check.note || "")}">
          </div>
        </div>`).join("")}
    </div>
    <button type="button" class="btn btn-primary btn-small" id="save-checks">Save checks</button>`;
  wireChecks(detail);

  // Estimate card
  $("#detail-estimate").innerHTML = `
    <h3>Estimate <span class="muted">${lines.length} line${lines.length === 1 ? "" : "s"}</span></h3>
    ${lines.length ? `
      <table class="estimate-table">
        <thead><tr><th>Item</th><th>Type</th><th class="num">Amount</th></tr></thead>
        <tbody>
          ${lines.map((line) => `
            <tr><td>${esc(line.item)}</td><td>${esc(PART_LABEL[line.part_type] || line.part_type)}</td>
            <td>${money(line.amount_inr)}</td></tr>`).join("")}
        </tbody>
        <tfoot><tr><td colspan="2">Gross estimate (before depreciation)</td>
          <td>${money(lines.reduce((sum, line) => sum + Number(line.amount_inr || 0), 0))}</td></tr></tfoot>
      </table>` : `<p class="hint">No estimate lines on this claim.</p>`}
    <p class="hint">${claim.triage_reason ? esc(claim.triage_reason) : "Depreciation, zero-dep and the deductible are applied by the engine when this claim is triaged."}</p>`;

  // Action card
  $("#detail-action").innerHTML = actionMarkup(detail);
  wireActionCard(detail);

  // Context cards
  $("#detail-policy").innerHTML = `
    <h3>Policy</h3>
    <dl class="meta-list">
      <div><dt>Policy no</dt><dd>${esc(policy.policy_no)}</dd></div>
      <div><dt>Holder</dt><dd>${esc(policy.holder_first_name)}</dd></div>
      <div><dt>Period</dt><dd>${esc(dateLong(policy.start_date))} – ${esc(dateLong(policy.end_date))}</dd></div>
      <div><dt>IDV</dt><dd>${money(policy.idv_inr)}</dd></div>
      <div><dt>Zero-dep</dt><dd>${policy.zero_dep_addon ? "Included" : "Not included"}</dd></div>
      <div><dt>NCB</dt><dd>${policy.ncb_percent}%</dd></div>
    </dl>`;

  $("#detail-vehicle").innerHTML = `
    <h3>Vehicle</h3>
    <dl class="meta-list">
      <div><dt>Model</dt><dd>${esc(policy.vehicle.make_model)}</dd></div>
      <div><dt>Reg no</dt><dd>${esc(policy.vehicle.reg_no)}</dd></div>
      <div><dt>First registered</dt><dd>${esc(dateLong(policy.vehicle.first_registration_date))}</dd></div>
      <div><dt>Incident</dt><dd>${esc(dateLong(claim.incident_date))}</dd></div>
      <div><dt>Reported</dt><dd>${esc(dateLong(claim.reported_at))}</dd></div>
    </dl>`;

  $("#detail-garage").innerHTML = `
    <h3>Garage</h3>
    <dl class="meta-list">
      <div><dt>Name</dt><dd>${esc(garage.name)}</dd></div>
      <div><dt>City</dt><dd>${esc(garage.city)}</dd></div>
      <div><dt>Cashless</dt><dd>${garage.network ? "Yes — network garage" : "No — reimbursement"}</dd></div>
    </dl>`;

  const events = [...(detail.events || [])].reverse();
  $("#detail-timeline").innerHTML = `
    <h3>Audit trail</h3>
    ${events.length ? events.map((event) => {
      const label = EVENT_LABEL[event.event_type] || event.event_type;
      const statusMove = event.from_status || event.to_status
        ? `${event.from_status || "—"} → ${event.to_status || "—"}` : "";
      return `
        <div class="timeline-item">
          <div class="t-head">${esc(label)}</div>
          <div class="t-meta">${esc(event.actor)} · ${esc(dateTime(event.event_at))}</div>
          ${statusMove ? `<div class="t-status">${esc(statusMove)}</div>` : ""}
          ${event.note ? `<div class="t-note">${esc(event.note)}</div>` : ""}
        </div>`;
    }).join("") : `<p class="hint">No events recorded.</p>`}`;
}

function wireChecks(detail) {
  const button = $("#save-checks");
  if (!button) return;
  button.addEventListener("click", async () => {
    const checks = $$("#detail-checks .check-row").map((row) => ({
      check_type: row.dataset.check,
      status: row.querySelector('[data-field="status"]').value,
      note: row.querySelector('[data-field="note"]').value.trim() || null,
    }));
    button.disabled = true;
    button.textContent = "Saving…";
    try {
      await api(`/api/claims/${encodeURIComponent(detail.claim.claim_id)}/checks`,
        { method: "PATCH", body: { checks } });
      const updated = await api(`/api/claims/${encodeURIComponent(detail.claim.claim_id)}`);
      state.detail = updated;
      renderDetail(updated);
      toast("Declaration checks saved.");
    } catch (err) {
      button.disabled = false;
      button.textContent = "Save checks";
      toast(err.message);
    }
  });
}

function actionMarkup(detail) {
  const claim = detail.claim;
  const next = detail.next_statuses || [];

  if (TERMINAL.has(claim.status)) {
    return `
      <h3>Status</h3>
      <p class="terminal-note">
        ${STATUS_LABEL[claim.status]}. This claim is closed — no further status changes are possible.
      </p>`;
  }

  if (claim.status === "REJECT_RECOMMENDED") {
    return `
      <h3>Decision needed</h3>
      <p class="reject-note">
        The engine recommends rejection. The customer hasn't been told and won't be until a human confirms.
        Confirm to reject, or override to send it back to manual review.
      </p>
      <div class="form-row">
        <label for="action-note">Note for the audit trail (required)</label>
        <textarea id="action-note" placeholder="Why are you confirming or overriding?"></textarea>
      </div>
      <p id="action-error" class="form-error hidden"></p>
      <div class="form-actions">
        <button type="button" id="confirm-reject" class="btn btn-danger">Confirm rejection</button>
        <button type="button" id="override-review" class="btn btn-ghost">Override — send to manual review</button>
      </div>`;
  }

  const lines = detail.lines || [];
  const gross = lines.reduce((sum, line) => sum + Number(line.amount_inr || 0), 0);
  const suggested = Math.max(0, Math.min(gross - 1000, Number(detail.policy?.idv_inr || 0) || gross - 1000));

  return `
    <h3>Update status</h3>
    <div class="form-row">
      <label for="action-status">Next status</label>
      <select id="action-status">
        ${next.map((status) => `<option value="${esc(status)}">${esc(STATUS_LABEL[status] || status)}</option>`).join("")}
      </select>
    </div>
    <div class="form-row" id="settle-amount-row">
      <label for="action-amount">Amount paid to the customer (₹)</label>
      <input id="action-amount" type="number" min="0" inputmode="numeric" value="${gross ? suggested : ""}">
      <p class="hint">Suggested from the estimate: gross less the ₹1,000 deductible, capped at IDV. Change it to the amount actually settled.</p>
    </div>
    <div class="form-row">
      <label for="action-note">Note for the audit trail (required)</label>
      <textarea id="action-note" placeholder="What did you check or decide?"></textarea>
    </div>
    <p id="action-error" class="form-error hidden"></p>
    <div class="form-actions">
      <button type="button" id="action-submit" class="btn btn-primary">Update status</button>
    </div>`;
}

function wireActionCard(detail) {
  const claim = detail.claim;
  const apply = async (target, button) => {
    const note = $("#action-note").value.trim();
    const error = $("#action-error");
    error.classList.add("hidden");
    if (!note) {
      error.textContent = "A note is required for every status change.";
      error.classList.remove("hidden");
      return;
    }
    button.disabled = true;
    const original = button.textContent;
    button.textContent = "Saving…";
    const body = { status: target, note };
    if (target === "SETTLED") {
      const amountInput = $("#action-amount");
      const amount = amountInput ? Number(amountInput.value) : NaN;
      if (!Number.isFinite(amount) || amount < 0) {
        error.textContent = "Enter the amount paid to the customer.";
        error.classList.remove("hidden");
        button.disabled = false;
        button.textContent = original;
        return;
      }
      body.approved_amount_inr = Math.round(amount);
    }
    try {
      const updated = await api(`/api/claims/${encodeURIComponent(claim.claim_id)}`, {
        method: "PATCH",
        body,
      });
      state.detail = updated;
      renderDetail(updated);
      toast(`Status updated to ${STATUS_LABEL[updated.claim.status] || updated.claim.status}.`);
      loadClaims(false);
    } catch (err) {
      error.textContent = err.message;
      error.classList.remove("hidden");
      button.disabled = false;
      button.textContent = original;
    }
  };

  if (TERMINAL.has(claim.status)) return;

  if (claim.status === "REJECT_RECOMMENDED") {
    $("#confirm-reject")?.addEventListener("click", (e) => apply("REJECTED", e.currentTarget));
    $("#override-review")?.addEventListener("click", (e) => apply("MANUAL_REVIEW", e.currentTarget));
    return;
  }

  const statusSelect = $("#action-status");
  const amountRow = $("#settle-amount-row");
  const syncAmountRow = () => {
    amountRow.classList.toggle("hidden", statusSelect.value !== "SETTLED");
  };
  statusSelect.addEventListener("change", syncAmountRow);
  syncAmountRow();

  $("#action-submit")?.addEventListener("click", (event) => {
    const target = statusSelect.value;
    apply(target, event.currentTarget);
  });
}

/* ---------- boot ---------- */

buildFilterOptions();
wireQueue();
loadClaims().then(route);
