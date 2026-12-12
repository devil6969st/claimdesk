/* ============================================================
   ClaimDesk — customer app logic
   Plain JS. One screen visible at a time; draft kept in localStorage.
   API contract and DB names follow docs/schema.md exactly.
   ============================================================ */

const API = "http://localhost:8000";
const NAME_KEY = "claimdesk.name";
const POLICY_KEY = "claimdesk.policy_no";
const DRAFT_PREFIX = "claimdesk.draft.";

const FINISHED = new Set(["SETTLED", "REJECTED", "AUTO_CLOSED"]);

const STATUS_PLAIN = {
  MANUAL_REVIEW: "With our claims team",
  SENIOR_REVIEW: "With a senior reviewer",
  REJECT_RECOMMENDED: "With our claims team",
  DOCS_PENDING: "Waiting for your documents",
  CUSTOMER_CONFIRMATION_PENDING: "Your decision needed",
  FAST_TRACK_APPROVED: "Approved",
  APPROVED: "Approved",
  SETTLED: "Settled",
  REJECTED: "Not approved",
  AUTO_CLOSED: "Closed",
};

const STATUS_TONE = {
  MANUAL_REVIEW: "brand",
  SENIOR_REVIEW: "brand",
  REJECT_RECOMMENDED: "brand",
  DOCS_PENDING: "warn",
  CUSTOMER_CONFIRMATION_PENDING: "warn",
  FAST_TRACK_APPROVED: "success",
  APPROVED: "success",
  SETTLED: "success",
  REJECTED: "danger",
  AUTO_CLOSED: "muted",
};

const CHECK_STATUS_LABEL = {
  PENDING: "Being checked by our team",
  VERIFIED: "Verified by our team",
  ISSUE: "We found an issue",
};

const STATUS_HELP = {
  MANUAL_REVIEW: "A claims specialist is checking your documents and estimate. There's nothing you need to do right now.",
  SENIOR_REVIEW: "A senior reviewer is looking at this claim because of its value or type. We'll update you as soon as there's a decision.",
  REJECT_RECOMMENDED: "A claims specialist is reviewing this claim. We'll tell you as soon as there's a decision.",
  DOCS_PENDING: "We need a few more documents from you before we can finish the review.",
  CUSTOMER_CONFIRMATION_PENDING: "Claiming could cost you more in lost no-claim bonus than it pays out. Tell us whether you'd like to go ahead.",
  FAST_TRACK_APPROVED: "Your claim is approved. We're arranging the payment now.",
  APPROVED: "Your claim is approved. We're arranging the payment now.",
  SETTLED: "We've paid this claim. It's complete — no further action from you.",
  REJECTED: "This claim wasn't approved. The history below shows when the decision was made.",
  AUTO_CLOSED: "This claim was closed because we didn't receive the documents we asked for. File a new claim if you'd still like to proceed.",
};

const STATUS_HEADLINE = {
  MANUAL_REVIEW: "We're reviewing your claim",
  SENIOR_REVIEW: "A senior reviewer is on it",
  REJECT_RECOMMENDED: "We're reviewing your claim",
  DOCS_PENDING: "We need a few documents",
  CUSTOMER_CONFIRMATION_PENDING: "It's your call",
  FAST_TRACK_APPROVED: "Your claim is approved",
  APPROVED: "Your claim is approved",
  SETTLED: "Your claim is settled",
  REJECTED: "Your claim wasn't approved",
  AUTO_CLOSED: "Your claim is closed",
};

const STATUS_TIMELINE = {
  MANUAL_REVIEW: "Review started",
  SENIOR_REVIEW: "Sent to a senior reviewer",
  REJECT_RECOMMENDED: "Review started",
  DOCS_PENDING: "Documents requested",
  CUSTOMER_CONFIRMATION_PENDING: "Your decision needed",
  FAST_TRACK_APPROVED: "Approved",
  APPROVED: "Approved",
  SETTLED: "Settled",
  REJECTED: "Not approved",
  AUTO_CLOSED: "Closed",
};

const EVENT_LABEL = {
  CLAIM_FILED: "Claim filed",
  STATUS_CHANGED: "Status updated",
  NOTE_ADDED: "Update from the claims team",
  DOCS_MISSING: "Documents requested",
  TRIAGED: "Automatic assessment complete",
  REMINDER_SENT: "Reminder sent",
  AUTO_CLOSED: "Claim closed",
  SLA_BREACH: "Escalated to the claims lead",
};

const CLAIM_TYPES = [
  ["accident", "Accident"],
  ["theft", "Theft"],
  ["flood", "Flood"],
  ["glass", "Broken glass"],
];

const CAUSES = [
  ["collision", "Collision or crash"],
  ["fire", "Fire"],
  ["flood", "Flood or waterlogging"],
  ["theft", "Theft"],
  ["glass", "Broken glass"],
  ["mechanical_breakdown", "Mechanical or electrical failure"],
];

const PART_TYPES = [
  ["metal", "Metal"],
  ["plastic", "Plastic"],
  ["rubber", "Rubber"],
  ["glass", "Glass"],
  ["fibreglass", "Fibreglass"],
  ["paint", "Paint"],
  ["labour", "Labour"],
];

const DOCS = [
  ["RC", "Registration certificate (RC)"],
  ["DRIVING_LICENCE", "Driving licence"],
  ["REPAIR_ESTIMATE", "Repair estimate"],
  ["PHOTOS", "Photos"],
  ["FIR", "FIR copy"],
  ["BOTH_KEYS", "Both car keys"],
];

// B1: only the documents the claim type actually requires are asked for.
// Mirrors backend/engine.py REQUIRED_DOCUMENTS (the source of truth).
const DOCS_BY_TYPE = {
  accident: ["RC", "DRIVING_LICENCE", "REPAIR_ESTIMATE", "PHOTOS"],
  theft: ["RC", "DRIVING_LICENCE", "FIR", "BOTH_KEYS"],
  flood: ["RC", "PHOTOS", "REPAIR_ESTIMATE"],
  glass: ["RC", "PHOTOS", "REPAIR_ESTIMATE"],
};

const DOC_LABEL = Object.fromEntries(DOCS);
const PART_LABEL = Object.fromEntries(PART_TYPES);

function docHint(doc, claimType) {
  switch (doc) {
    case "RC":
      return "The car's registration certificate — it ties the vehicle and owner to the policy.";
    case "DRIVING_LICENCE":
      return claimType === "theft"
        ? "The licence of the person who was driving when the car was taken."
        : "The licence of the person who was driving at the time of the incident.";
    case "REPAIR_ESTIMATE":
      return "The garage's itemised estimate for the repair, with parts and labour.";
    case "PHOTOS":
      return "Clear photos of the damage — one wide shot and close-ups.";
    case "FIR":
      return "The police FIR copy. A theft claim can't be verified without it.";
    case "BOTH_KEYS":
      return "Both sets of car keys, including the spare — checked during verification.";
    default:
      return "";
  }
}

const state = {
  name: null,
  policies: [],
  allClaims: [],
  policy: null,
  today: null,
  active: false,
  claims: [],
  tab: "active",
  garages: null,
  draft: null,
  maxStep: 1,
  detail: null,
  currentClaimId: null,
  lastFiledId: null,
};

/* ---------- tiny helpers ---------- */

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

function nowIstString() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type)?.value || "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}`;
}

function todayIstString() {
  return nowIstString().slice(0, 10);
}

function statusPill(status) {
  const tone = STATUS_TONE[status] || "muted";
  return `<span class="pill pill-${tone}">${esc(STATUS_PLAIN[status] || status)}</span>`;
}

function typeLabel(type) {
  return (CLAIM_TYPES.find(([value]) => value === type) || [type, type])[1];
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

/* ---------- screen routing ---------- */

const SCREENS = ["entry", "dashboard", "file", "done", "track"];

function showScreen(name) {
  SCREENS.forEach((screen) => {
    const el = $(`#screen-${screen}`);
    if (el) el.classList.toggle("hidden", screen !== name);
  });
  $("#car-picker").classList.toggle("hidden", !state.policy);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function setOffline(isOffline) {
  $("#offline").classList.toggle("hidden", !isOffline);
}

/* ---------- entry + portfolio ---------- */

async function init() {
  try {
    await api("/api/health");
    setOffline(false);
  } catch {
    setOffline(true);
    showScreen("entry");
    return;
  }
  const stored = localStorage.getItem(NAME_KEY);
  if (stored) {
    try {
      await loadCustomer(stored);
      return;
    } catch {
      localStorage.removeItem(NAME_KEY);
      localStorage.removeItem(POLICY_KEY);
    }
  }
  showScreen("entry");
}

function carLabel(item) {
  const p = item.policy;
  const suffix = item.active ? "" : " · policy ended";
  return `${p.vehicle.make_model} · ${p.vehicle.reg_no} · ${p.policy_no}${suffix}`;
}

function renderCarSelect() {
  const select = $("#car-select");
  select.innerHTML = state.policies.map((item) =>
    `<option value="${esc(item.policy.policy_no)}">${esc(carLabel(item))}</option>`).join("");
  if (state.policy) select.value = state.policy.policy_no;
  $("#greeting").textContent = state.name ? `Hi, ${state.name} ·` : "";
}

function clearDraft() {
  if (state.draft) {
    localStorage.removeItem(draftKey());
    state.draft = null;
  }
}

function applyPolicy(policyNo, { resetTab = true } = {}) {
  const item = state.policies.find((entry) => entry.policy.policy_no === policyNo)
    || state.policies[0];
  if (!item) return false;
  const changed = state.policy && state.policy.policy_no !== item.policy.policy_no;
  if (changed) clearDraft();
  state.policy = item.policy;
  state.active = item.active;
  state.claims = state.allClaims.filter((claim) => claim.policy_no === item.policy.policy_no);
  if (resetTab) state.tab = "active";
  localStorage.setItem(POLICY_KEY, item.policy.policy_no);
  renderCarSelect();
  return true;
}

async function loadCustomer(name) {
  const data = await api(`/api/customers?name=${encodeURIComponent(name)}`);
  state.name = data.customer.name;
  state.today = data.today;
  state.policies = data.policies || [];
  state.allClaims = data.claims || [];
  localStorage.setItem(NAME_KEY, state.name);
  if (!state.policies.length) throw new Error("No policies found for that name.");
  const stored = localStorage.getItem(POLICY_KEY);
  const wanted = state.policies.some((item) => item.policy.policy_no === stored)
    ? stored : state.policies[0].policy.policy_no;
  applyPolicy(wanted);
  renderDashboard();
  showScreen("dashboard");
}

async function refreshClaims() {
  if (!state.name) return;
  const data = await api(`/api/customers?name=${encodeURIComponent(state.name)}`);
  state.today = data.today;
  state.policies = data.policies || [];
  state.allClaims = data.claims || [];
  const current = state.policy?.policy_no;
  const wanted = state.policies.some((item) => item.policy.policy_no === current)
    ? current
    : state.policies[0]?.policy.policy_no;
  if (!wanted) {
    state.policy = null;
    state.claims = [];
    return;
  }
  state.policy = state.policies.find((item) => item.policy.policy_no === wanted).policy;
  state.active = state.policies.find((item) => item.policy.policy_no === wanted).active;
  state.claims = state.allClaims.filter((claim) => claim.policy_no === wanted);
  renderCarSelect();
}

function renderDashboard() {
  const p = state.policy;
  const v = p.vehicle;
  const holder = p.holder_first_name;
  const activePill = state.active
    ? `<span class="policy-pill ok">Active policy</span>`
    : `<span class="policy-pill expired">Policy ended</span>`;

  $("#policy-summary").innerHTML = `
    <div class="policy-card">
      <div class="policy-top">
        <div>
          <p class="eyebrow" style="color:#cfcbff">Your policy</p>
          <h1>${esc(holder)}'s ${esc(v.make_model)}</h1>
          <p class="muted" style="margin:0">${esc(p.policy_no)} · <span class="reg-plate">${esc(v.reg_no)}</span></p>
        </div>
        ${activePill}
      </div>
      <div class="policy-meta">
        <div>Policy period<strong>${esc(dateLong(p.start_date))} – ${esc(dateLong(p.end_date))}</strong></div>
        <div>IDV<strong>${money(p.idv_inr)}</strong></div>
        <div>Zero-dep<strong>${p.zero_dep_addon ? "Included" : "Not included"}</strong></div>
      </div>
    </div>`;

  const cta = $("#file-cta");
  if (state.active) {
    cta.innerHTML = `
      <div class="file-cta">
        <p>Had an accident, theft, flood or broken glass?
          <span>File it here — it takes about two minutes.</span>
        </p>
        <button class="btn btn-primary" id="start-file">File a claim</button>
      </div>`;
    $("#start-file").addEventListener("click", startFiling);
  } else {
    cta.innerHTML = `
      <div class="file-cta">
        <p class="blocked">You can't file a new claim for this car
          <span>Your policy ended on ${esc(dateLong(p.end_date))}. Claims can only be filed for incidents
          during the policy period — from ${esc(dateLong(p.start_date))} to ${esc(dateLong(p.end_date))}.</span>
        </p>
      </div>`;
  }

  const activeClaims = state.claims.filter((c) => !FINISHED.has(c.status));
  const finishedClaims = state.claims.filter((c) => FINISHED.has(c.status));
  $("#count-active").textContent = activeClaims.length ? `(${activeClaims.length})` : "";

  $$(".tab").forEach((tab) => {
    const isActive = tab.dataset.tab === state.tab;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  const list = state.tab === "active" ? activeClaims : finishedClaims;
  renderClaimList(list, state.tab);
}

function stageIndex(status) {
  if (FINISHED.has(status)) return 4;
  if (status === "FAST_TRACK_APPROVED" || status === "APPROVED") return 3;
  if (status === "CUSTOMER_CONFIRMATION_PENDING") return 2;
  return 1;
}

function moneyState(claim) {
  if (claim.status === "SETTLED") {
    return claim.approved_amount_inr != null
      ? { label: `Paid ${money(claim.approved_amount_inr)}`, tone: "success" }
      : { label: "Paid", tone: "success" };
  }
  if (claim.status === "REJECTED") return { label: "Not paid", tone: "danger" };
  if (claim.status === "AUTO_CLOSED") return { label: "Not paid", tone: "muted" };
  return null;
}

function renderClaimList(claims, tab) {
  const list = $("#claims-list");
  if (!claims.length) {
    list.innerHTML = tab === "active"
      ? `<div class="empty"><strong>Nothing in progress</strong>When you file a claim, it will appear here with its stage and updates.</div>`
      : `<div class="empty"><strong>No finished claims yet</strong>Claims show here once they're settled, rejected or closed.</div>`;
    return;
  }

  list.innerHTML = claims.map((claim) => {
    const stage = stageIndex(claim.status);
    const segments = [1, 2, 3, 4].map((n) =>
      `<span class="${n < stage ? "done" : n === stage && !FINISHED.has(claim.status) ? "current" : ""}"></span>`
    ).join("");
    const paid = moneyState(claim);

    const right = paid
      ? `<span class="pill pill-${paid.tone}">${esc(paid.label)}</span>`
      : ["FAST_TRACK_APPROVED", "APPROVED"].includes(claim.status)
        ? `<span class="muted">Payment being arranged</span>`
        : claim.estimated_payable_inr != null
          ? `<span>Estimate <span class="money">${money(claim.estimated_payable_inr)}</span></span>`
          : `<span class="muted">Payout confirmed after review</span>`;

    const sub = `${esc(typeLabel(claim.claim_type))} · filed ${esc(dateLong(claim.reported_at))}`;

    return `
      <button class="claim-card tone-${esc(STATUS_TONE[claim.status] || "muted")}" data-id="${esc(claim.claim_id)}">
        <div class="claim-card-top">
          <span class="claim-id">${esc(claim.claim_id)}</span>
          ${statusPill(claim.status)}
        </div>
        <div class="claim-card-sub">${sub}</div>
        <div class="stagebar" aria-hidden="true">${segments}</div>
        <div class="claim-card-foot">
          <span>${claim.status === "DOCS_PENDING" ? "We need something from you" : "Updated " + esc(dateLong(claim.status_updated_at || claim.reported_at))}</span>
          ${right}
        </div>
      </button>`;
  }).join("");

  list.querySelectorAll(".claim-card").forEach((card) => {
    card.addEventListener("click", () => openTracking(card.dataset.id));
  });
}

/* ---------- filing ---------- */

function draftKey() {
  return DRAFT_PREFIX + (state.policy ? state.policy.vehicle.reg_no : "unknown");
}

function blankDraft() {
  return {
    step: 1,
    claim_type: "accident",
    incident_date: state.today || todayIstString(),
    description: "",
    location: state.policy?.city || "",
    garage_id: "",
    declarations: {
      driver_had_valid_licence: false,
      alcohol_involved: true,
      commercial_use: true,
    },
    cause: "collision",
    documents: [],
    estimate: [{ item: "", part_type: "metal", amount: "" }],
  };
}

function loadDraft() {
  const raw = localStorage.getItem(draftKey());
  const base = blankDraft();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw);
    const estimate = Array.isArray(parsed.estimate) && parsed.estimate.length
      ? parsed.estimate : base.estimate;
    return {
      ...base,
      ...parsed,
      declarations: { ...base.declarations, ...(parsed.declarations || {}) },
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      estimate,
      step: Math.min(Math.max(Number(parsed.step) || 1, 1), 5),
    };
  } catch {
    return base;
  }
}

function saveDraft() {
  if (!state.draft) return;
  localStorage.setItem(draftKey(), JSON.stringify(state.draft));
}

function garageCities() {
  return [...new Set((state.garages || []).map((g) => g.city))].sort();
}

function fillGarages() {
  const city = state.draft.location;
  const garages = (state.garages || []).filter((g) => g.city === city);
  $("#garage").innerHTML = garages.map((g) =>
    `<option value="${esc(g.garage_id)}">${esc(g.name)} — ${esc(g.city)}${g.network ? " (Cashless)" : " (Reimbursement)"}</option>`
  ).join("");
  if (!garages.some((g) => g.garage_id === state.draft.garage_id)) {
    state.draft.garage_id = garages[0] ? garages[0].garage_id : "";
  }
  $("#garage").value = state.draft.garage_id;
}

function docOptionsMarkup(claimType) {
  const docs = DOCS_BY_TYPE[claimType] || DOCS_BY_TYPE.accident;
  state.draft.documents = state.draft.documents.filter((doc) => docs.includes(doc));
  return docs.map((value) => `
    <label class="doc-option">
      <input type="checkbox" value="${esc(value)}" ${state.draft.documents.includes(value) ? "checked" : ""}>
      <span class="doc-option-text">
        <strong>${esc(DOC_LABEL[value] || value)}</strong>
        <small>${esc(docHint(value, claimType))}</small>
      </span>
    </label>`).join("");
}

function renderDocs() {
  $("#doc-list").innerHTML = docOptionsMarkup(state.draft.claim_type);
}

function renderTheftDocs() {
  $("#theft-doc-list").innerHTML = docOptionsMarkup("theft");
}

function fillSelect(select, options) {
  select.innerHTML = options.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join("");
}

async function startFiling() {
  if (!state.active) { toast("This policy has ended — you can't file a new claim."); return; }

  if (!state.garages) {
    try {
      state.garages = (await api("/api/garages")).garages || [];
    } catch (err) {
      toast(`Could not load garages: ${err.message}`);
      return;
    }
  }

  state.draft = loadDraft();
  state.maxStep = state.draft.step;

  fillSelect($("#claim-type"), CLAIM_TYPES);
  fillSelect($("#cause"), CAUSES);

  const cities = garageCities();
  if (!cities.includes(state.draft.location)) {
    state.draft.location = cities.includes(state.policy.city) ? state.policy.city : cities[0];
  }
  $("#location").innerHTML = cities.map((city) =>
    `<option value="${esc(city)}">${esc(city)}</option>`).join("");
  $("#location").value = state.draft.location;
  fillGarages();

  $("#claim-type").value = state.draft.claim_type;
  renderDocs();

  $("#incident-date").value = state.draft.incident_date;
  $("#incident-date").max = state.today || todayIstString();
  $("#date-hint").textContent = `Today is ${dateLong(state.today || todayIstString())}. The date can't be in the future.`;
  $("#description").value = state.draft.description || "";
  $("#cause").value = state.draft.cause;
  $("#decl-licence").checked = !!state.draft.declarations.driver_had_valid_licence;
  $("#decl-alcohol").checked = !state.draft.declarations.alcohol_involved;
  $("#decl-commercial").checked = !state.draft.declarations.commercial_use;

  $("#file-car").textContent =
    `${state.policy.vehicle.make_model} · ${state.policy.vehicle.reg_no} · policy ${state.policy.policy_no}`;
  $("#car-context").innerHTML = [
    ["Car", state.policy.vehicle.make_model],
    ["Registration", state.policy.vehicle.reg_no],
    ["Policy", state.policy.policy_no],
    ["Policy period", `${dateLong(state.policy.start_date)} – ${dateLong(state.policy.end_date)}`],
  ].map(([label, value]) => `
    <div class="context-item"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join("");

  renderEstimateRows();
  syncTheftMode();
  renderFileSummary();
  setStep(state.draft.step, false);
  showScreen("file");
}

function readForm() {
  if (!state.draft) return;
  const d = state.draft;
  d.claim_type = $("#claim-type").value;
  d.incident_date = $("#incident-date").value;
  d.description = $("#description").value;
  if (d.claim_type === "theft") {
    // Theft skips the garage step; keep the placeholder garage and defaults intact.
    d.cause = "theft";
    d.declarations = {
      driver_had_valid_licence: $("#theft-decl-licence").checked,
      alcohol_involved: !$("#theft-decl-alcohol").checked,
      commercial_use: !$("#theft-decl-commercial").checked,
    };
    d.documents = $$("#theft-doc-list input:checked").map((input) => input.value);
  } else {
    d.location = $("#location").value;
    d.garage_id = $("#garage").value;
    d.cause = $("#cause").value;
    d.declarations = {
      driver_had_valid_licence: $("#decl-licence").checked,
      alcohol_involved: !$("#decl-alcohol").checked,
      commercial_use: !$("#decl-commercial").checked,
    };
    d.documents = $$("#doc-list input:checked").map((input) => input.value);
  }

  d.estimate = $$("#estimate-rows .estimate-row").map((row) => ({
    item: row.querySelector('[data-field="item"]').value,
    part_type: row.querySelector('[data-field="part_type"]').value,
    amount: row.querySelector('[data-field="amount"]').value,
  }));
}

function ensureTheftGarage() {
  const garages = state.garages || [];
  if (!garages.length) return;
  if (garages.some((g) => g.garage_id === state.draft.garage_id)) return;
  const own = garages.find((g) => g.city === state.policy?.city) || garages[0];
  state.draft.garage_id = own.garage_id;
  state.draft.location = own.city;
}

function syncTheftMode() {
  const theft = state.draft.claim_type === "theft";
  $("#theft-note").classList.toggle("hidden", !theft);
  $("#theft-docs").classList.toggle("hidden", !theft);
  $("#theft-declarations").classList.toggle("hidden", !theft);
  $("#estimate-rows").classList.toggle("hidden", theft);
  $("#add-line").classList.toggle("hidden", theft);
  $("#estimate-lede").classList.toggle("hidden", theft);
  $("#estimate-title").textContent = theft ? "Your payout" : "What's being repaired?";
  if (theft) {
    ensureTheftGarage();
    renderTheftDocs();
    $("#theft-decl-licence").checked = !!state.draft.declarations.driver_had_valid_licence;
    $("#theft-decl-alcohol").checked = !state.draft.declarations.alcohol_involved;
    $("#theft-decl-commercial").checked = !state.draft.declarations.commercial_use;
  }
}

function renderEstimateRows() {
  const rows = state.draft.estimate;
  $("#estimate-rows").innerHTML = rows.map((row, i) => `
    <div class="estimate-row" data-index="${i}">
      <div>
        <label>Part or work</label>
        <input data-field="item" value="${esc(row.item)}" placeholder="e.g. Rear bumper">
      </div>
      <div>
        <label>Type</label>
        <select data-field="part_type">
          ${PART_TYPES.map(([value, label]) =>
            `<option value="${value}" ${row.part_type === value ? "selected" : ""}>${label}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>Amount (₹)</label>
        <input data-field="amount" type="number" min="0" inputmode="numeric"
               value="${esc(row.amount)}" placeholder="0">
      </div>
      <button type="button" class="remove-line" title="Remove this part"
              ${rows.length === 1 ? "disabled" : ""}>×</button>
    </div>`).join("");
}

function renderFileSummary() {
  const d = state.draft;
  const garage = (state.garages || []).find((g) => g.garage_id === d.garage_id);
  const requiredDocs = DOCS_BY_TYPE[d.claim_type] || DOCS_BY_TYPE.accident;
  const docCount = d.documents.filter((doc) => requiredDocs.includes(doc)).length;

  let moneyBlock = "";
  if (d.claim_type === "theft") {
    moneyBlock = `
      <div class="summary-line total"><span>Payout basis (IDV − ₹1,000)</span>
        <span>${money(Math.max(0, (state.policy.idv_inr || 0) - 1000))}</span></div>
      <div class="summary-line"><span>Paid only after our claims team verifies the theft</span><span></span></div>`;
  } else {
    const total = d.estimate.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
    moneyBlock = `
      <div class="summary-line"><span>Garage estimate (before deductions)</span><span>${money(total)}</span></div>
      <div class="summary-line"><span>Compulsory deductible</span><span>− ₹1,000</span></div>
      <div class="summary-line total"><span>Final payout is confirmed after review</span><span></span></div>`;
  }

  const theft = d.claim_type === "theft";
  const contextBlock = theft ? "" : `
    <div class="summary-line"><span>Location</span><span>${esc(d.location || "Not chosen")}</span></div>
    <div class="summary-line"><span>Garage</span><span>${esc(garage ? garage.name : "Not chosen")}</span></div>`;

  $("#file-summary").innerHTML = `
    <h4>Before you submit</h4>
    <div class="summary-line"><span>Claim type</span><span>${esc(typeLabel(d.claim_type))}</span></div>
    <div class="summary-line"><span>When</span><span>${esc(dateLong(d.incident_date))}</span></div>
    ${contextBlock}
    <div class="summary-line"><span>Documents shared</span><span>${docCount} of ${requiredDocs.length}</span></div>
    ${moneyBlock}`;
}

const STEP_LABELS = ["Your car", "What happened", "Location & garage", "Documents", "Estimate"];

function renderProgress() {
  const current = state.draft.step;
  const theft = state.draft.claim_type === "theft";
  $("#file-progress").innerHTML = STEP_LABELS.map((label, i) => {
    const n = i + 1;
    const skipped = theft && (n === 3 || n === 4);
    const cls = skipped ? "skipped" : n < current ? "done" : n === current ? "current" : "";
    const locked = n > state.maxStep || skipped;
    return `
      <li class="${cls}">
        <button type="button" data-step="${n}" ${locked ? "disabled" : ""} aria-current="${n === current ? "step" : "false"}">
          <span class="dot">${n < current && !skipped ? "✓" : n}</span>
          <span class="label">${esc(label)}</span>
        </button>
      </li>`;
  }).join("");
  $$("#file-progress button").forEach((button) => {
    button.addEventListener("click", () => {
      const target = Number(button.dataset.step);
      if (theft && (target === 3 || target === 4)) return;
      if (target <= state.maxStep) setStep(target, true);
    });
  });
}

function setStep(n, readFirst) {
  if (readFirst) {
    readForm();
    saveDraft();
  }
  state.draft.step = n;
  state.maxStep = Math.max(state.maxStep, n);
  if (n === 4) renderDocs();
  saveDraft();
  syncTheftMode();
  renderFileSummary();
  renderProgress();

  $$("#file-form .step").forEach((step) => {
    step.classList.toggle("hidden", Number(step.dataset.step) !== n);
  });
  $("#step-error").classList.add("hidden");
  $("#step-back").classList.toggle("hidden", n === 1);
  $("#step-next").classList.toggle("hidden", n === 5);
  $("#submit-claim").classList.toggle("hidden", n !== 5);
  $("#file-form").scrollIntoView({ block: "start", behavior: "smooth" });
}

function showStepError(message) {
  const el = $("#step-error");
  el.textContent = message;
  el.classList.remove("hidden");
}

function validateStep(n) {
  const d = state.draft;
  if (d.claim_type === "theft" && (n === 3 || n === 4)) return "";
  if (n === 2) {
    if (!d.claim_type) return "Choose the type of claim.";
    if (!d.incident_date) return "Choose the date the incident happened.";
    if (d.incident_date > (state.today || todayIstString())) return "The incident date can't be in the future.";
    if (d.description.trim().length < 5) return "Tell us briefly what happened (at least a few words).";
  }
  if (n === 3) {
    if (!state.draft.location) return "Choose your location.";
    if (!state.draft.garage_id) return "Choose the garage repairing your car.";
    if (!d.cause) return "Choose what caused the damage.";
    if (!d.declarations.driver_had_valid_licence ||
        d.declarations.alcohol_involved ||
        d.declarations.commercial_use) {
      return "Please confirm all three declarations. If any of them isn't true, the claim may not be payable.";
    }
  }
  if (n === 5 && d.claim_type === "theft") {
    if (!d.declarations.driver_had_valid_licence ||
        d.declarations.alcohol_involved ||
        d.declarations.commercial_use) {
      return "Please confirm all three declarations. If any of them isn't true, the claim may not be payable.";
    }
  }
  if (n === 5 && d.claim_type !== "theft") {
    const valid = d.estimate.filter((row) => row.item.trim() && Number(row.amount) > 0);
    if (!valid.length) return "Add at least one damaged part with an amount.";
    if (d.estimate.some((row) => row.item.trim() && !(Number(row.amount) > 0))) {
      return "Every part needs an amount greater than zero.";
    }
  }
  return "";
}

function nextStep() {
  readForm();
  const error = validateStep(state.draft.step);
  if (error) { showStepError(error); return; }
  saveDraft();
  // Theft skips the garage and documents steps: go straight to the payout
  // screen, which carries the theft documents and declarations.
  if (state.draft.step === 2 && state.draft.claim_type === "theft") {
    setStep(5, false);
    return;
  }
  if (state.draft.step < 5) setStep(state.draft.step + 1, false);
}

function previousStep() {
  readForm();
  saveDraft();
  if (state.draft.claim_type === "theft" && state.draft.step === 5) {
    setStep(2, false);
    return;
  }
  if (state.draft.step > 1) setStep(state.draft.step - 1, false);
}

async function submitClaim() {
  readForm();
  for (let n = 1; n <= 5; n += 1) {
    const error = validateStep(n);
    if (error) {
      setStep(n, false);
      showStepError(error);
      return;
    }
  }
  saveDraft();

  const d = state.draft;
  const estimate = d.claim_type === "theft"
    ? [{ item: "Vehicle (theft)", part_type: "total", amount_inr: state.policy.idv_inr }]
    : d.estimate
        .filter((row) => row.item.trim() && Number(row.amount) > 0)
        .map((row) => ({
          item: row.item.trim(),
          part_type: row.part_type,
          amount_inr: Number(row.amount),
        }));

  const payload = {
    policy_no: state.policy.policy_no,
    claim_type: d.claim_type,
    incident_date: d.incident_date,
    reported_at: nowIstString(),
    garage_id: d.garage_id,
    description: d.description.trim(),
    declarations: {
      driver_had_valid_licence: d.declarations.driver_had_valid_licence,
      alcohol_involved: d.declarations.alcohol_involved,
      commercial_use: d.declarations.commercial_use,
      cause: d.cause,
    },
    documents_submitted: d.documents,
    estimate,
  };

  const button = $("#submit-claim");
  button.disabled = true;
  button.textContent = "Filing…";
  try {
    const result = await api("/api/claims", { method: "POST", body: payload });
    localStorage.removeItem(draftKey());
    state.lastFiledId = result.claim_id;
    await refreshClaims().catch(() => {});
    renderDone(result.claim_id);
    showScreen("done");
  } catch (err) {
    button.disabled = false;
    button.textContent = "Submit claim";
    showStepError(err.message);
  }
}

async function renderDone(claimId) {
  $("#done-id").textContent = claimId;
  $("#done-status").textContent =
    "Your claim is in. We're assessing it and will update this page as it moves.";
  $("#done-roadmap").innerHTML = roadmapMarkup("MANUAL_REVIEW");
  $("#done-summary").innerHTML = "";
  $("#done-track").onclick = () => openTracking(claimId);
  $("#done-home").onclick = () => goDashboard();

  try {
    const detail = await api(`/api/claims/${encodeURIComponent(claimId)}`);
    const claim = detail.claim;
    $("#done-status").textContent = STATUS_HELP[claim.status]
      || "Your claim is in. We'll update this page as it moves.";
    $("#done-roadmap").innerHTML = roadmapMarkup(claim.status);
    const missing = detail.missing_documents || [];
    let payoutLine;
    let verificationLine = "";
    if (claim.claim_type === "theft") {
      payoutLine = `<div class="summary-line total"><span>Payout basis (IDV − ₹1,000)</span>
           <span>${money(Math.max(0, (detail.policy.idv_inr || 0) - 1000))}</span></div>`;
      verificationLine = `<div class="verification-note" style="margin:14px 0 0">
           <h3>Our claims team checks theft claims first</h3>
           <p>The police report, both keys and the vehicle details are verified before any
           payout. Money is released only after that check passes — the amount above is an
           estimate, not a promise of payment.</p>
         </div>`;
    } else if (claim.estimated_payable_inr != null) {
      payoutLine = `<div class="summary-line total"><span>Estimated payout</span>
           <span>${money(claim.estimated_payable_inr)}</span></div>`;
    } else {
      payoutLine = `<div class="summary-line total"><span>Payout</span><span>Confirmed after review</span></div>`;
    }
    $("#done-summary").innerHTML = `
      <h4>What we still need</h4>
      ${missing.length
        ? `<ul style="margin:0 0 10px;padding-left:20px">${missing.map((doc) =>
            `<li><strong>${esc(DOC_LABEL[doc] || doc)}</strong>
              <small>${esc(docHint(doc, claim.claim_type))}</small></li>`).join("")}</ul>`
        : `<p style="margin:0 0 10px">Everything we need is with us.</p>`}
      ${payoutLine}
      ${verificationLine}`;
  } catch {
    $("#done-summary").innerHTML = "";
  }
}

/* ---------- tracking ---------- */

function roadmapFor(status) {
  const steps = [
    { label: "Claim filed", detail: "We have your details and documents." },
    { label: "Review", detail: "A claims specialist checks your estimate and documents." },
    { label: "Decision", detail: "We approve your claim or explain why we can't." },
    { label: "Payment", detail: "The money reaches your bank account." },
  ];

  let completed = 1;
  let negativeIndex = -1;
  let closed = false;

  if (["FAST_TRACK_APPROVED", "APPROVED"].includes(status)) completed = 3;
  else if (status === "SETTLED") completed = 4;
  else if (status === "REJECTED") { completed = 2; negativeIndex = 2; }
  else if (status === "AUTO_CLOSED") { completed = 1; negativeIndex = 1; closed = true; }
  else if (status === "CUSTOMER_CONFIRMATION_PENDING") completed = 2;

  return steps.map((step, i) => {
    let state = i < completed ? "done" : i === completed ? "current" : "todo";
    let label = step.label;
    let detail = step.detail;
    if (i === negativeIndex) {
      state = "negative";
      label = closed ? "Closed" : "Not approved";
      detail = closed
        ? "We didn't receive the documents we asked for."
        : "We couldn't approve this claim. The decision is final.";
    }
    if (status === "DOCS_PENDING" && i === 1) {
      detail = "Paused until you send the documents we asked for.";
    }
    if (closed && i > 1) {
      label = i === 3 ? "Payment" : label;
      detail = "Not applicable — this claim is closed.";
    }
    return { label, detail, state };
  });
}

function roadmapMarkup(status) {
  return roadmapFor(status).map((step) => `
    <li class="${step.state}">
      <span class="dot" aria-hidden="true"></span>
      <span class="r-label">${esc(step.label)}</span>
      <span class="r-detail">${esc(step.detail)}</span>
    </li>`).join("");
}

async function openTracking(claimId) {
  state.currentClaimId = claimId;
  try {
    const detail = await api(`/api/claims/${encodeURIComponent(claimId)}`);
    state.detail = detail;
    renderTracking(detail);
    showScreen("track");
  } catch (err) {
    toast(err.message);
  }
}

function payoutFor(claim) {
  const theftPending = claim.claim_type === "theft" && claim.status !== "SETTLED";
  if (claim.status === "SETTLED" && claim.approved_amount_inr != null) {
    return { amount: claim.approved_amount_inr, caption: "Paid" };
  }
  if (claim.approved_amount_inr != null) {
    return { amount: claim.approved_amount_inr, caption: "Approved payout" };
  }
  if (claim.estimated_payable_inr != null) {
    return {
      amount: claim.estimated_payable_inr,
      caption: theftPending
        ? "Estimated payout — paid only after our claims team verifies the theft"
        : "Estimated payout",
    };
  }
  if (["FAST_TRACK_APPROVED", "APPROVED"].includes(claim.status)) {
    return { amount: null, caption: "Payment is being arranged. We'll confirm the amount before it's paid." };
  }
  return { amount: null, caption: "We'll confirm your payout once we've reviewed the estimate." };
}

function renderTracking(detail) {
  const claim = detail.claim;
  const policy = detail.policy;
  const garage = detail.garage;
  const payout = payoutFor(claim);

  $("#track-head").innerHTML = `
    <div class="track-head-card">
      <div class="track-head-top">
        <div>
          <h1>Claim ${esc(claim.claim_id)}</h1>
          <div class="track-head-sub">${esc(typeLabel(claim.claim_type))} · filed ${esc(dateLong(claim.reported_at))}</div>
        </div>
        ${statusPill(claim.status)}
      </div>
    </div>`;

  const missing = detail.missing_documents || [];
  const awaitingDocs = !FINISHED.has(claim.status) &&
    !["APPROVED", "FAST_TRACK_APPROVED"].includes(claim.status);
  const docsOutstanding = missing.length > 0 && awaitingDocs;
  const help = docsOutstanding && claim.status !== "DOCS_PENDING"
    ? "A claims specialist is checking your claim. Sending the documents listed below will help us finish sooner."
    : (STATUS_HELP[claim.status] || "");

  $("#track-status-card").innerHTML = `
    <div class="status-card-top">
      <h3>${esc(STATUS_HEADLINE[claim.status] || STATUS_PLAIN[claim.status] || claim.status)}</h3>
      ${statusPill(claim.status)}
    </div>
    <p class="muted" style="margin:0">${esc(help)}</p>
    ${payout.amount != null
      ? `<div class="payout-amount">${money(payout.amount)}</div>
         <p class="payout-caption">${esc(payout.caption)}</p>`
      : `<p class="payout-caption" style="margin-top:12px">${esc(payout.caption)}</p>`}`;

  const theftPending = claim.claim_type === "theft" && !FINISHED.has(claim.status);
  $("#track-verification").innerHTML = theftPending
    ? `<div class="verification-note">
         <h3>This theft claim is being verified</h3>
         <p>A claims specialist checks the police report, both sets of keys and the vehicle's
         details before the claim can be paid. The payout above is an estimate, not a promise —
         money is released only after that check.</p>
       </div>`
    : "";

  $("#track-docs-panel").innerHTML = docsOutstanding
    ? `<div class="docs-needed">
         <h3>Documents we still need</h3>
         <p>Send these when you can. We need them to finish your claim.</p>
         <ul>${missing.map((doc) =>
           `<li><strong>${esc(DOC_LABEL[doc] || doc)}</strong>
             <small>${esc(docHint(doc, claim.claim_type))}</small></li>`).join("")}</ul>
       </div>`
    : "";

  const checks = detail.declaration_checks || [];
  const checksVerified = checks.filter((check) => check.status === "VERIFIED").length;
  $("#track-checks").innerHTML = checks.length
    ? `<div class="checks-panel">
         <h3>Checks by our team <span>${checksVerified} of ${checks.length} verified</span></h3>
         <p>We check the statements you made when you filed this claim.</p>
         <ul>
           ${checks.map((check) => `
             <li class="check-${check.status.toLowerCase()}">
               <span class="check-name">${esc(check.label)}</span>
               <span class="check-result">${esc(CHECK_STATUS_LABEL[check.status] || check.status)}</span>
               ${check.note ? `<small>${esc(check.note)}</small>` : ""}
             </li>`).join("")}
         </ul>
       </div>`
    : "";

  $("#track-roadmap").innerHTML = roadmapMarkup(claim.status);

  const meta = [
    ["Policy", policy.policy_no],
    ["Car", policy.vehicle.make_model],
    ["Incident date", dateLong(claim.incident_date)],
    ["Garage", garage.name],
    ["Filed", dateLong(claim.reported_at)],
  ];
  $("#track-meta").innerHTML = meta.map(([label, value]) =>
    `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("");

  const docs = detail.documents || [];
  $("#track-docs").innerHTML = docs.length
    ? `<div class="doc-chips" style="margin-top:16px">${docs.map((doc) =>
        `<span class="doc-chip">${esc(DOC_LABEL[doc] || doc)}</span>`).join("")}</div>
       <p class="hint">${missing.length ? "The list above is what's still missing." : "Everything needed is with us."}</p>`
    : `<p class="hint" style="margin-top:14px">No documents shared yet.</p>`;

  const events = [...(detail.events || [])].reverse();
  $("#track-timeline").innerHTML = events.length
    ? events.map((event) => {
        let label = EVENT_LABEL[event.event_type] || event.event_type;
        if (event.event_type === "STATUS_CHANGED" && event.to_status) {
          label = STATUS_TIMELINE[event.to_status] || STATUS_PLAIN[event.to_status] || event.to_status;
        }
        const showNote = event.event_type === "CLAIM_FILED" || event.event_type === "DOCS_MISSING";
        return `
          <div class="timeline-item">
            <div class="t-label">${esc(label)}</div>
            ${showNote && event.note ? `<div class="t-note">${esc(event.note)}</div>` : ""}
            <div class="t-time">${esc(dateTime(event.event_at))}</div>
          </div>`;
      }).join("")
    : `<p class="hint">No updates yet.</p>`;
}

/* ---------- dashboard actions ---------- */

async function goDashboard() {
  try {
    await refreshClaims();
    renderDashboard();
    showScreen("dashboard");
  } catch (err) {
    toast(err.message);
  }
}

/* ---------- wiring ---------- */

$("#name-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("#customer-name").value.trim();
  const errorEl = $("#name-error");
  errorEl.classList.add("hidden");
  if (!name) {
    errorEl.textContent = "Enter your name to continue.";
    errorEl.classList.remove("hidden");
    return;
  }
  try {
    localStorage.removeItem(POLICY_KEY);
    await loadCustomer(name);
  } catch (err) {
    errorEl.textContent = err.message.includes("No policies")
      ? "We couldn't find any policies for that name. Check the spelling and try again."
      : err.message;
    errorEl.classList.remove("hidden");
  }
});

$$(".sample-name").forEach((button) => {
  button.addEventListener("click", () => {
    $("#customer-name").value = button.dataset.name;
    $("#name-form").requestSubmit();
  });
});

$("#brand-home").addEventListener("click", (event) => {
  event.preventDefault();
  showScreen(state.policy ? "dashboard" : "entry");
});

$("#car-select").addEventListener("change", () => {
  if (!applyPolicy($("#car-select").value)) return;
  renderDashboard();
  showScreen("dashboard");
});

$("#switch-customer").addEventListener("click", () => {
  clearDraft();
  localStorage.removeItem(NAME_KEY);
  localStorage.removeItem(POLICY_KEY);
  state.name = null;
  state.policies = [];
  state.allClaims = [];
  state.policy = null;
  state.claims = [];
  state.detail = null;
  $("#customer-name").value = "";
  showScreen("entry");
  $("#customer-name").focus();
});

$("#retry").addEventListener("click", init);

$$(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.tab = tab.dataset.tab;
    renderDashboard();
  });
});

$("#file-back").addEventListener("click", goDashboard);
$("#step-back").addEventListener("click", previousStep);
$("#step-next").addEventListener("click", nextStep);
$("#submit-claim").addEventListener("click", submitClaim);

$("#file-form").addEventListener("input", () => {
  readForm();
  saveDraft();
  if (state.draft.step === 5) renderFileSummary();
});
$("#file-form").addEventListener("change", () => {
  readForm();
  saveDraft();
  if (state.draft.step === 5) renderFileSummary();
});

$("#claim-type").addEventListener("change", () => {
  const wasTheft = state.draft.claim_type === "theft";
  const nextType = $("#claim-type").value;
  const docsBefore = [...state.draft.documents];

  // Carry declarations across whichever screen currently holds them.
  if (nextType === "theft") {
    $("#theft-decl-licence").checked = !!state.draft.declarations.driver_had_valid_licence;
    $("#theft-decl-alcohol").checked = !state.draft.declarations.alcohol_involved;
    $("#theft-decl-commercial").checked = !state.draft.declarations.commercial_use;
  } else if (wasTheft) {
    $("#decl-licence").checked = $("#theft-decl-licence").checked;
    $("#decl-alcohol").checked = $("#theft-decl-alcohol").checked;
    $("#decl-commercial").checked = $("#theft-decl-commercial").checked;
  }

  readForm();
  if (nextType === "theft") {
    const allowed = DOCS_BY_TYPE.theft;
    state.draft.documents = [...new Set([
      ...docsBefore.filter((doc) => allowed.includes(doc)),
      ...state.draft.documents.filter((doc) => allowed.includes(doc)),
    ])];
  }
  renderDocs();
  saveDraft();

  if (nextType === "theft") {
    if (state.draft.step >= 3) {
      setStep(5, false);
      return;
    }
  } else if (wasTheft && state.draft.step === 5) {
    if (state.draft.cause === "theft") state.draft.cause = "collision";
    setStep(3, false);
    return;
  }
  syncTheftMode();
  renderFileSummary();
});

$("#location").addEventListener("change", () => {
  readForm();
  state.draft.location = $("#location").value;
  fillGarages();
  saveDraft();
  renderFileSummary();
});

$("#add-line").addEventListener("click", () => {
  state.draft.estimate.push({ item: "", part_type: "metal", amount: "" });
  renderEstimateRows();
  saveDraft();
});

$("#estimate-rows").addEventListener("click", (event) => {
  const remove = event.target.closest(".remove-line");
  if (!remove || state.draft.estimate.length === 1) return;
  const row = remove.closest(".estimate-row");
  state.draft.estimate.splice(Number(row.dataset.index), 1);
  renderEstimateRows();
  saveDraft();
  renderFileSummary();
});

$("#track-back").addEventListener("click", goDashboard);
$("#track-refresh").addEventListener("click", () => {
  if (state.currentClaimId) openTracking(state.currentClaimId);
});

init();
