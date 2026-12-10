/**
 * ClaimReady — Redesigned Minimalist Application Controller
 * Preserves all existing claim-processing functionality while delivering
 * a calm visual hierarchy, natural vertical scrolling, subtle 3D motion,
 * grouped Claim Review workspace, and modular AI Model Router visibility.
 */

import {
  CLAIM_CATEGORIES,
  INITIAL_SYNTHETIC_CLAIMS,
  PIPELINE_STAGE_DEFINITIONS
} from "./data/syntheticClaims.js";
import {
  validateUploadedFile,
  formatFileSize,
  splitFilenameForDisplay,
  buildSimulatedOcrRecord
} from "./modules/ocrModule.js";
import { mapOcrToClaimSchema } from "./modules/extractionModule.js";
import { runDeterministicValidation } from "./modules/validationEngine.js";
import {
  saveFieldCorrection,
  markFieldVerified,
  removeClaimDocument,
  markClaimReviewed,
  buildStructuredClaimSummary,
  getFormattedTimestamp
} from "./modules/reviewManager.js";
import {
  AI_PROVIDERS,
  AI_SERVICES,
  ROUTING_POLICIES,
  resolveServiceRoute,
  runSyntheticMultiModelComparison
} from "./modules/modelRouter.js";

const STORAGE_KEY_CLAIMS = "claimready_synthetic_claims_v2";

const state = {
  claims: loadInitialClaims(),
  activeClaimId: "CLM-2026-8491",
  currentView: "overview", // 'overview' | 'claims' | 'new-claim' | 'review-queue' | 'reports' | 'settings'
  reviewSubTab: "fields", // 'fields' | 'validation' | 'stages' | 'audit'
  searchQuery: "",
  activeDocumentId: null,
  routerPolicy: "local_first",
  multiModelComparison: null,
  uploadDraft: {
    patientName: "SYNTHETIC-PT: Samuel K. Thorne",
    memberId: "AET-608214-SYN",
    payerName: "Aetna Commercial Select (Synthetic)",
    category: CLAIM_CATEGORIES[0],
    serviceDate: "2026-11-14",
    dischargeDate: "2026-11-17",
    primaryIcd10: "K35.80",
    priorAuth: "",
    files: [
      { name: "ub04_appendectomy_ledger_9012.pdf", size: 1245184, type: "application/pdf", status: "Ready (Simulated)" },
      { name: "discharge_summary_thorne_signed.pdf", size: 762880, type: "application/pdf", status: "Ready (Simulated)" },
      { name: "payer_id_card_thorne_front.png", size: 389120, type: "image/png", status: "Ready (Simulated)" }
    ],
    uploadError: null
  }
};

function loadInitialClaims() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CLAIMS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    // Ignore storage parse issues
  }
  return structuredClone(INITIAL_SYNTHETIC_CLAIMS);
}

function persistClaims() {
  try {
    localStorage.setItem(STORAGE_KEY_CLAIMS, JSON.stringify(state.claims));
  } catch (e) {
    // Ignore storage quota errors
  }
}

function getActiveClaim() {
  return state.claims.find((c) => c.id === state.activeClaimId) || state.claims[0];
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderFilenameHtml(filename) {
  const { base, ext } = splitFilenameForDisplay(filename);
  return `<span class="filename" title="${escapeHtml(filename)}"><span>${escapeHtml(base)}</span>${escapeHtml(ext)}</span>`;
}

function formatAverageProcessingTime(claims) {
  const valid = claims.map((c) => Number(c.processingMinutes)).filter((n) => Number.isFinite(n) && n > 0);
  if (valid.length === 0) return "4h 34m";
  const avgMins = Math.round(valid.reduce((a, b) => a + b, 0) / valid.length);
  const hours = Math.floor(avgMins / 60);
  const mins = avgMins % 60;
  return `${hours}h ${String(mins).padStart(2, "0")}m`;
}

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast-card";
  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
    <button type="button" class="text-link-btn" aria-label="Dismiss notification">Dismiss</button>
  `;
  toast.querySelector("button").addEventListener("click", () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.isConnected) toast.remove();
  }, 4200);
}

function navigateTo(view, claimId = null, subTab = null) {
  if (claimId) {
    state.activeClaimId = claimId;
    state.activeDocumentId = null;
  }
  if (subTab) {
    state.reviewSubTab = subTab;
  }
  state.currentView = view;
  renderApp();
  window.scrollTo({ top: 0, behavior: "auto" });
}

/* ==========================================================================
   Theme Toggle & Mobile Drawer
   ========================================================================== */
function setupThemeToggle() {
  const toggleBtn = document.getElementById("theme-toggle-btn");
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!toggleBtn || !meta) return;

  function getRenderedScheme() {
    if (meta.content === "dark" || meta.content === "light") return meta.content;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  toggleBtn.addEventListener("click", () => {
    const target = getRenderedScheme() === "dark" ? "light" : "dark";
    meta.content = target;
    try {
      localStorage.setItem("color-scheme", target);
    } catch (e) {
      // Ignore storage error
    }
    showToast(`Theme switched to ${target === "dark" ? "Dark" : "Light"} mode.`);
  });

  window.addEventListener("storage", (event) => {
    if (event.key === "color-scheme" && event.newValue) {
      meta.content = event.newValue;
    }
  });
}

function setupMobileDrawer() {
  const drawer = document.getElementById("mobile-drawer");
  const openBtn = document.getElementById("drawer-open");
  const closeBtn = document.getElementById("drawer-close");
  if (!drawer || !openBtn || !closeBtn) return;

  const scroller = drawer.querySelector(".Drawer-scroller");
  const sheet = drawer.querySelector(".Drawer-sheet");

  async function openDrawer() {
    drawer.showModal();
    if (!CSS.supports("scroll-initial-target", "nearest")) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    scroller.scrollTo({ left: 0, behavior: "auto" });
  }

  function closeDrawer() {
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
  }

  const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      if (entry.intersectionRatio < visibleThreshold) {
        if (drawer.open) drawer.close();
        openBtn.setAttribute("aria-expanded", "false");
      }
      if (entry.intersectionRatio === 1) {
        openBtn.setAttribute("aria-expanded", "true");
      }
    },
    { root: drawer, threshold: [visibleThreshold, 1] }
  );
  observer.observe(sheet);

  if (!CSS.supports("animation-timeline: scroll()")) {
    scroller.addEventListener("scroll", () => {
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / Math.max(sheet.offsetWidth, 1)));
      drawer.style.setProperty("--drawer-backdrop", String(ratio));
    });
  }

  openBtn.addEventListener("click", openDrawer);
  closeBtn.addEventListener("click", closeDrawer);

  drawer.addEventListener("click", (event) => {
    if (!sheet.contains(event.target)) closeDrawer();
  });

  drawer.addEventListener("cancel", (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeDrawer();
    }
  });

  window.__closeClaimReadyDrawer = closeDrawer;
}

function setupGlobalSearch() {
  const searchInput = document.getElementById("global-search-input");
  if (!searchInput) return;

  searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value.trim();
    if (state.currentView !== "claims") {
      state.currentView = "claims";
    }
    renderApp();
  });

  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      document.activeElement !== searchInput &&
      !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)
    ) {
      e.preventDefault();
      searchInput.focus();
    }
  });
}

function syncSidebarNav() {
  document.querySelectorAll("#desktop-nav-list .nav-item").forEach((btn) => {
    const key = btn.getAttribute("data-nav");
    if (key === state.currentView) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });

  const mobileList = document.getElementById("mobile-nav-list");
  const desktopList = document.getElementById("desktop-nav-list");
  if (mobileList && desktopList) {
    mobileList.innerHTML = desktopList.innerHTML;
    mobileList.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-nav");
        if (window.__closeClaimReadyDrawer) window.__closeClaimReadyDrawer();
        navigateTo(key || "overview");
      });
    });
  }
}

/* ==========================================================================
   Inline Workflow Progress (Rendered ONLY in New Claim & Claim Review)
   ========================================================================== */
function renderInlineWorkflowProgress(currentStageIndex, status) {
  const isReady = status === "Ready for Export";
  return `
    <div class="inline-workflow-progress" aria-label="Claim workflow progress">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;">
        <span class="supporting-text">Workflow progress (Simulated pipeline)</span>
        <span class="supporting-text" style="font-family:var(--font-mono);">
          ${isReady ? "Human review complete" : `Stage ${Math.min(currentStageIndex + 1, 6)} of 6 · ${escapeHtml(PIPELINE_STAGE_DEFINITIONS[currentStageIndex]?.label || "In progress")}`}
        </span>
      </div>
      <div class="inline-workflow-steps">
        ${PIPELINE_STAGE_DEFINITIONS.map((stage) => {
          const isDone = isReady || stage.index < currentStageIndex;
          const isActive = !isReady && stage.index === currentStageIndex;
          return `
            <div class="inline-step ${isDone ? "is-done" : ""} ${isActive ? "is-active" : ""}">
              <div class="inline-step-bar"></div>
              <span>${escapeHtml(stage.label)}</span>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

/* ==========================================================================
   1. Overview (Redesigned Calm Dashboard)
   ========================================================================== */
function renderOverviewView() {
  const totalClaims = state.claims.length;
  const awaitingReview = state.claims.filter((c) => c.status !== "Ready for Export").length;
  const readyCount = totalClaims - awaitingReview;
  const avgTime = formatAverageProcessingTime(state.claims);

  const reviewQueue = state.claims.filter((c) => c.status !== "Ready for Export");

  // Aggregate recent activity across all claims
  const recentActivity = state.claims
    .flatMap((c) =>
      (c.auditTrail || []).map((a) => ({
        timestamp: a.timestamp,
        claimId: c.id,
        description: `${c.id} — ${a.action}`
      }))
    )
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1))
    .slice(0, 6);

  const readyPct = Math.round((readyCount / Math.max(totalClaims, 1)) * 100);
  const flaggedCount = state.claims.filter((c) => runDeterministicValidation(c).unresolvedCount > 0).length;
  const cleanCount = totalClaims - flaggedCount;
  const cleanPct = Math.round((cleanCount / Math.max(totalClaims, 1)) * 100);

  return `
    <section class="view-fade-enter" aria-labelledby="overview-title">
      <!-- A. Page Header -->
      <div class="page-header">
        <div>
          <h1 id="overview-title" class="page-title">Overview</h1>
          <p class="page-subtitle">
            AI-assisted claim preparation and deterministic validation. Baseline manual workflow is 5–6 hours per complex claim; reduction toward 1–2 hours is under measured evaluation.
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-action="go-view" data-target="new-claim">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
            </svg>
            <span>New Claim</span>
          </button>
        </div>
      </div>

      <!-- B. Three KPI Metrics (Subtle 3D Pointer Tilt) -->
      <div class="section-block kpi-grid-3">
        <article class="kpi-card tilt-card reveal-item" style="--reveal-delay: 0ms;">
          <span class="kpi-label">Claims processed</span>
          <span class="kpi-value">${totalClaims}</span>
          <span class="kpi-meta">${readyCount} verified ready · Synthetic sample data</span>
        </article>

        <article class="kpi-card tilt-card reveal-item" style="--reveal-delay: 70ms;">
          <span class="kpi-label">Awaiting review</span>
          <span class="kpi-value">${awaitingReview}</span>
          <span class="kpi-meta">${flaggedCount} with unresolved validation flags</span>
        </article>

        <article class="kpi-card tilt-card reveal-item" style="--reveal-delay: 140ms;">
          <span class="kpi-label">Average processing time</span>
          <span class="kpi-value">${avgTime}</span>
          <span class="kpi-meta">Simulated baseline · Target 1–2h under testing</span>
        </article>
      </div>

      <!-- C. Main Processing Overview (One Simple Chart) -->
      <section class="section-block surface-panel reveal-item" style="--reveal-delay: 160ms;" aria-labelledby="overview-chart-heading">
        <div class="section-header">
          <div>
            <h2 id="overview-chart-heading" class="section-heading">Processing overview</h2>
            <p class="section-note">Simulated cohort throughput across automated preparation and human review stages</p>
          </div>
          <span class="supporting-text" style="font-family:var(--font-mono);">Simulated sample data</span>
        </div>

        <div class="overview-chart-list">
          <div class="overview-bar-row">
            <span class="overview-bar-label">Documents ingested &amp; classified</span>
            <div class="overview-bar-track"><div class="overview-bar-fill" style="width: 100%"></div></div>
            <span class="overview-bar-value">${totalClaims}/${totalClaims}</span>
          </div>
          <div class="overview-bar-row">
            <span class="overview-bar-label">OCR &amp; schema extracted</span>
            <div class="overview-bar-track"><div class="overview-bar-fill" style="width: 100%"></div></div>
            <span class="overview-bar-value">${totalClaims}/${totalClaims}</span>
          </div>
          <div class="overview-bar-row">
            <span class="overview-bar-label">Passed deterministic rules</span>
            <div class="overview-bar-track"><div class="overview-bar-fill" style="width: ${cleanPct}%"></div></div>
            <span class="overview-bar-value">${cleanCount}/${totalClaims}</span>
          </div>
          <div class="overview-bar-row">
            <span class="overview-bar-label">Human review signed off</span>
            <div class="overview-bar-track"><div class="overview-bar-fill is-highlight" style="width: ${readyPct}%"></div></div>
            <span class="overview-bar-value">${readyCount}/${totalClaims}</span>
          </div>
        </div>
      </section>

      <!-- D. Review Queue & E. Recent Activity -->
      <div class="dashboard-split">
        <section class="surface-panel reveal-item" style="--reveal-delay: 200ms;" aria-labelledby="review-queue-heading">
          <div class="section-header">
            <div>
              <h2 id="review-queue-heading" class="section-heading">Review queue</h2>
              <p class="section-note">Claims requiring human verification before export</p>
            </div>
            <button type="button" class="text-link-btn" data-action="go-view" data-target="claims">View all claims</button>
          </div>

          <ul class="clean-list">
            ${
              reviewQueue.length === 0
                ? `<li class="clean-list-row"><span class="supporting-text">No claims awaiting review.</span></li>`
                : reviewQueue
                    .map((c) => {
                      const val = runDeterministicValidation(c);
                      return `
                        <li class="clean-list-row">
                          <div>
                            <div style="font-family:var(--font-mono);font-size:0.875rem;font-weight:500;">${escapeHtml(c.id)}</div>
                            <div class="supporting-text">${escapeHtml(c.patientName)}</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;">
                            <span class="status-dot-label">
                              <span class="status-dot ${val.unresolvedCount > 0 ? "dot-flagged" : "dot-violet"}" aria-hidden="true"></span>
                              ${escapeHtml(c.status)}
                            </span>
                            <span class="supporting-text" style="font-family:var(--font-mono);">
                              ${val.unresolvedCount} unresolved
                            </span>
                            <button
                              type="button"
                              class="btn btn-primary btn-sm"
                              data-action="inspect-claim"
                              data-claim-id="${escapeHtml(c.id)}"
                              data-dest="review-queue"
                            >
                              Review
                            </button>
                          </div>
                        </li>
                      `;
                    })
                    .join("")
            }
          </ul>
        </section>

        <section class="surface-panel reveal-item" style="--reveal-delay: 250ms;" aria-labelledby="recent-activity-heading">
          <div class="section-header">
            <div>
              <h2 id="recent-activity-heading" class="section-heading">Recent activity</h2>
              <p class="section-note">Latest extraction, validation, and reviewer events</p>
            </div>
          </div>

          <ul class="clean-list">
            ${recentActivity
              .map(
                (item) => `
                  <li class="activity-row">
                    <span class="activity-time">${escapeHtml(item.timestamp.slice(5, 16))}</span>
                    <span style="color:var(--text-secondary);">${escapeHtml(item.description)}</span>
                  </li>
                `
              )
              .join("")}
          </ul>
        </section>
      </div>
    </section>
  `;
}

/* ==========================================================================
   2. All Claims View
   ========================================================================== */
function renderAllClaimsView() {
  const filteredClaims = state.claims.filter((c) => {
    if (!state.searchQuery) return true;
    const q = state.searchQuery.toLowerCase();
    return (
      c.id.toLowerCase().includes(q) ||
      c.patientName.toLowerCase().includes(q) ||
      c.memberId.toLowerCase().includes(q) ||
      c.payerName.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  return `
    <section class="view-fade-enter" aria-labelledby="all-claims-title">
      <div class="page-header">
        <div>
          <h1 id="all-claims-title" class="page-title">All Claims</h1>
          <p class="page-subtitle">Synthetic claim packets prepared in demo mode. Select any claim to review extracted fields or export its summary.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-ghost" data-action="reset-demo-data">Reset Demo Data</button>
          <button type="button" class="btn btn-primary" data-action="go-view" data-target="new-claim">New Claim</button>
        </div>
      </div>

      <div class="surface-panel">
        <div tabindex="0" role="region" aria-labelledby="all-claims-title" class="table-wrapper">
          <table class="data-table">
            <caption>Synthetic sample claims (${filteredClaims.length} shown)</caption>
            <thead>
              <tr>
                <th scope="col">Claim Reference</th>
                <th scope="col">Synthetic Patient</th>
                <th scope="col">Payer</th>
                <th scope="col">Total Billed</th>
                <th scope="col">Issues</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filteredClaims
                .map((c) => {
                  const val = runDeterministicValidation(c);
                  const totalField = c.extractedFields.find((f) => f.fieldName.toLowerCase().includes("total billed"));
                  const billedNum = parseFloat(totalField?.editableValue || "0");
                  return `
                    <tr>
                      <th scope="row">${escapeHtml(c.id)}</th>
                      <td>
                        <div>${escapeHtml(c.patientName)}</div>
                        <div class="supporting-text" style="font-family:var(--font-mono);">${escapeHtml(c.memberId)}</div>
                      </td>
                      <td>${escapeHtml(c.payerName)}</td>
                      <td style="font-family:var(--font-mono);">$${billedNum.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                      <td style="font-family:var(--font-mono);">
                        ${val.unresolvedCount > 0 ? `<span class="flag-indicator">${val.unresolvedCount} flagged</span>` : `<span class="supporting-text">0</span>`}
                      </td>
                      <td>
                        <span class="status-dot-label">
                          <span class="status-dot ${c.status === "Ready for Export" ? "dot-ready" : val.unresolvedCount > 0 ? "dot-flagged" : "dot-violet"}" aria-hidden="true"></span>
                          ${escapeHtml(c.status)}
                        </span>
                      </td>
                      <td>
                        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
                          <button type="button" class="btn btn-primary btn-sm" data-action="inspect-claim" data-claim-id="${escapeHtml(c.id)}" data-dest="review-queue">Review</button>
                          <button type="button" class="btn btn-ghost btn-sm" data-action="inspect-claim" data-claim-id="${escapeHtml(c.id)}" data-dest="reports">Report</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

/* ==========================================================================
   3. New Claim / Document Upload View
   ========================================================================== */
function renderNewClaimView() {
  const draft = state.uploadDraft;
  return `
    <section class="view-fade-enter" aria-labelledby="new-claim-title">
      <div class="page-header">
        <div>
          <h1 id="new-claim-title" class="page-title">New Claim</h1>
          <p class="page-subtitle">Upload supporting PDF, JPG, or PNG records (max 15 MB per file) to run simulated classification, OCR, and deterministic validation.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-ghost" data-action="add-sample-duplicate-file">+ Add Duplicate Test File</button>
          <button type="button" class="btn btn-primary" data-action="submit-new-claim">Create Claim &amp; Extract</button>
        </div>
      </div>

      ${renderInlineWorkflowProgress(0, "Draft")}

      <div class="upload-layout-grid">
        <div class="surface-panel">
          <div class="section-header">
            <div>
              <h2 class="card-heading">Claim details (Synthetic)</h2>
              <p class="section-note">Do not enter real patient health information in demo mode</p>
            </div>
          </div>

          <div class="form-grid">
            <div class="form-field">
              <label class="form-label" for="draft-patient-name">Synthetic patient name</label>
              <input type="text" id="draft-patient-name" class="form-input" value="${escapeHtml(draft.patientName)}">
            </div>
            <div class="form-field">
              <label class="form-label" for="draft-member-id">Subscriber member ID</label>
              <input type="text" id="draft-member-id" class="form-input" value="${escapeHtml(draft.memberId)}">
            </div>
            <div class="form-field form-field-full">
              <label class="form-label" for="draft-category">Claim category</label>
              <select id="draft-category" class="form-select">
                ${CLAIM_CATEGORIES.map(
                  (cat) => `<option value="${escapeHtml(cat)}" ${cat === draft.category ? "selected" : ""}>${escapeHtml(cat)}</option>`
                ).join("")}
              </select>
            </div>
            <div class="form-field">
              <label class="form-label" for="draft-payer">Payer organization</label>
              <input type="text" id="draft-payer" class="form-input" value="${escapeHtml(draft.payerName)}">
            </div>
            <div class="form-field">
              <label class="form-label" for="draft-icd10">Primary ICD-10-CM code</label>
              <input type="text" id="draft-icd10" class="form-input" value="${escapeHtml(draft.primaryIcd10)}">
            </div>
            <div class="form-field">
              <label class="form-label" for="draft-service-date">Admission / service date</label>
              <input type="date" id="draft-service-date" class="form-input" value="${escapeHtml(draft.serviceDate)}">
            </div>
            <div class="form-field">
              <label class="form-label" for="draft-discharge-date">Discharge date</label>
              <input type="date" id="draft-discharge-date" class="form-input" value="${escapeHtml(draft.dischargeDate)}">
            </div>
            <div class="form-field form-field-full">
              <label class="form-label" for="draft-prior-auth">Prior authorization reference (optional — leave blank to test missing-field check)</label>
              <input type="text" id="draft-prior-auth" class="form-input" placeholder="e.g. PA-2026-9910" value="${escapeHtml(draft.priorAuth)}">
            </div>
          </div>
        </div>

        <div class="surface-panel">
          <div class="section-header">
            <div>
              <h2 class="card-heading">Supporting documents</h2>
              <p class="section-note">Accepted: PDF, JPG, PNG · Maximum 15 MB per file</p>
            </div>
            <button type="button" class="text-link-btn" data-action="restore-preset-files">Restore sample files</button>
          </div>

          <div
            id="claim-dropzone"
            class="dropzone-area"
            tabindex="0"
            role="button"
            aria-label="Drop PDF, JPG, or PNG claim files here or press Enter to browse"
          >
            <div style="font-weight:500;margin-block-end:0.35rem;">Drop files here or click to browse</div>
            <div class="supporting-text">UB-04, CMS-1500, Clinical Discharge Summary, Operative Report, or Payer Card</div>
            <input type="file" id="claim-file-input" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple hidden>
          </div>

          ${
            draft.uploadError
              ? `<div role="alert" class="field-alert-line" style="margin-block-start:1rem;">${escapeHtml(draft.uploadError)}</div>`
              : ""
          }

          <ul class="uploaded-files-list">
            ${
              draft.files.length === 0
                ? `<li class="uploaded-file-row"><span class="supporting-text">No files staged.</span></li>`
                : draft.files
                    .map(
                      (file, idx) => `
                        <li class="uploaded-file-row">
                          ${renderFilenameHtml(file.name)}
                          <span class="supporting-text" style="font-family:var(--font-mono);">${formatFileSize(file.size)}</span>
                          <button type="button" class="btn btn-destructive btn-sm" data-action="remove-draft-file" data-file-index="${idx}">
                            Remove
                          </button>
                        </li>
                      `
                    )
                    .join("")
            }
          </ul>
        </div>
      </div>
    </section>
  `;
}

/* ==========================================================================
   4. Claim Review Workspace (Grouped 6 Collapsible Sections + Left Viewer)
   ========================================================================== */
function categorizeFieldIntoGroup(field) {
  const name = field.fieldName.toLowerCase();
  if (name.includes("patient") || name.includes("member") || name.includes("subscriber") || name.includes("dob")) {
    return "patient";
  }
  if (name.includes("provider") || name.includes("facility") || name.includes("npi")) {
    return "provider";
  }
  if (name.includes("admission") || name.includes("discharge") || name.includes("service date")) {
    return "admission";
  }
  if (name.includes("total") || name.includes("billed") || name.includes("charge")) {
    return "billing";
  }
  if (name.includes("diagnosis") || name.includes("icd") || name.includes("procedure") || name.includes("cpt")) {
    return "clinical";
  }
  return "authorization";
}

function renderFieldRowHtml(field, validation) {
  const confPct = Math.round(field.confidence * 100);
  const isVerified = field.verificationStatus === "Verified";
  const isFlagged = !isVerified && (field.confidence < 0.78 || field.verificationStatus === "Flagged" || !String(field.editableValue).trim());

  let quickFixButton = "";
  if (field.inconsistencyAlert && !isVerified) {
    if (field.conflictingValue) {
      quickFixButton = `<button type="button" class="btn btn-secondary btn-sm" data-action="apply-suggested-val" data-field-id="${escapeHtml(field.id)}" data-suggested="${escapeHtml(field.conflictingValue)}">Use ${escapeHtml(field.conflictingValue)}</button>`;
    } else if (field.fieldName.toLowerCase().includes("total billed")) {
      quickFixButton = `<button type="button" class="btn btn-secondary btn-sm" data-action="apply-suggested-val" data-field-id="${escapeHtml(field.id)}" data-suggested="${validation.lineItemSum.toFixed(2)}">Reconcile to $${validation.lineItemSum.toFixed(2)}</button>`;
    } else if (field.fieldName.toLowerCase().includes("prior authorization")) {
      quickFixButton = `<button type="button" class="btn btn-secondary btn-sm" data-action="apply-suggested-val" data-field-id="${escapeHtml(field.id)}" data-suggested="PA-2026-44910-VER">Insert Verified Auth</button>`;
    }
  }

  return `
    <div class="field-row ${isFlagged ? "is-flagged" : ""}">
      <div class="field-row-top">
        <label class="field-row-label" for="input-${escapeHtml(field.id)}">${escapeHtml(field.fieldName)}</label>
        <div class="field-row-meta">
          <span style="font-family:var(--font-mono);">${confPct}% conf</span>
          <button type="button" class="source-doc-link" data-action="focus-source-doc" data-doc-filename="${escapeHtml(field.sourceDocument)}">
            ${escapeHtml(field.sourceDocument)}
          </button>
          ${
            isVerified
              ? `<span class="verified-indicator"><span class="status-dot dot-ready" aria-hidden="true"></span>Verified</span>`
              : isFlagged
              ? `<span class="flag-indicator">Flagged</span>`
              : `<span class="supporting-text">Unverified</span>`
          }
        </div>
      </div>

      ${
        field.inconsistencyAlert && !isVerified
          ? `<div class="field-alert-line">
              <span>${escapeHtml(field.inconsistencyAlert)}</span>
              ${quickFixButton}
            </div>`
          : ""
      }

      <div class="field-row-controls">
        <div>
          <input
            type="text"
            id="input-${escapeHtml(field.id)}"
            class="form-input"
            value="${escapeHtml(field.editableValue)}"
            placeholder="Enter verified value..."
          >
          ${
            String(field.editableValue).trim() !== String(field.extractedValue).trim()
              ? `<div class="supporting-text" style="margin-block-start:0.25rem;font-family:var(--font-mono);">Original OCR: ${escapeHtml(field.extractedValue || "[BLANK]")}</div>`
              : ""
          }
        </div>
        <div class="field-row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="save-field-correction" data-field-id="${escapeHtml(field.id)}">Save</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="mark-field-verified" data-field-id="${escapeHtml(field.id)}">Verify</button>
        </div>
      </div>
    </div>
  `;
}

function renderClaimReviewView() {
  const claim = getActiveClaim();
  const validation = runDeterministicValidation(claim);

  if (!state.activeDocumentId || !claim.documents.some((d) => d.id === state.activeDocumentId)) {
    state.activeDocumentId = claim.documents[0]?.id || null;
  }
  const activeDoc = claim.documents.find((d) => d.id === state.activeDocumentId) || claim.documents[0];

  const grouped = {
    patient: [],
    provider: [],
    admission: [],
    billing: [],
    clinical: [],
    authorization: []
  };
  for (const field of claim.extractedFields) {
    grouped[categorizeFieldIntoGroup(field)].push(field);
  }

  const sections = [
    { key: "patient", title: "1. Patient and subscriber details", fields: grouped.patient, fallbackMeta: `${claim.patientName} · DOB ${claim.patientDob} · Member ${claim.memberId}` },
    { key: "provider", title: "2. Provider and facility details", fields: grouped.provider, fallbackMeta: `${claim.providerFacility} · NPI ${claim.providerNpi} · ${claim.payerName}` },
    { key: "admission", title: "3. Admission and discharge information", fields: grouped.admission },
    { key: "billing", title: "4. Billing and line items", fields: grouped.billing, includeLineItems: true },
    { key: "clinical", title: "5. Procedure and diagnosis information", fields: grouped.clinical },
    { key: "authorization", title: "6. Authorization and supporting information", fields: grouped.authorization }
  ];

  return `
    <section class="view-fade-enter" aria-labelledby="review-title">
      <div class="page-header">
        <div>
          <h1 id="review-title" class="page-title">Claim Review · ${escapeHtml(claim.id)}</h1>
          <p class="page-subtitle">${escapeHtml(claim.patientName)} · ${escapeHtml(claim.category)}</p>
        </div>
        <div class="page-actions">
          <label for="review-claim-switcher" class="sr-only">Switch claim</label>
          <select id="review-claim-switcher" class="form-select" style="width:auto;min-width:210px;">
            ${state.claims
              .map(
                (c) =>
                  `<option value="${escapeHtml(c.id)}" ${c.id === claim.id ? "selected" : ""}>${escapeHtml(c.id)} — ${escapeHtml(c.status)}</option>`
              )
              .join("")}
          </select>
          <button type="button" class="btn btn-primary" data-action="mark-claim-reviewed">
            Mark Claim Reviewed
          </button>
        </div>
      </div>

      ${renderInlineWorkflowProgress(claim.currentStageIndex, claim.status)}

      <div class="review-subnav">
        <div class="review-tabs" role="tablist" aria-label="Claim review sections">
          <button type="button" role="tab" class="review-tab-btn" aria-selected="${state.reviewSubTab === "fields"}" data-action="set-review-tab" data-tab="fields">
            Extracted Fields
          </button>
          <button type="button" role="tab" class="review-tab-btn" aria-selected="${state.reviewSubTab === "validation"}" data-action="set-review-tab" data-tab="validation">
            Validation Report (${validation.unresolvedCount})
          </button>
          <button type="button" role="tab" class="review-tab-btn" aria-selected="${state.reviewSubTab === "stages"}" data-action="set-review-tab" data-tab="stages">
            Processing Stages
          </button>
          <button type="button" role="tab" class="review-tab-btn" aria-selected="${state.reviewSubTab === "audit"}" data-action="set-review-tab" data-tab="audit">
            Audit History (${claim.auditTrail.length})
          </button>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="go-view" data-target="reports">Open Claim Summary</button>
      </div>

      ${
        state.reviewSubTab === "fields"
          ? `
            <div class="review-workspace-grid">
              <!-- Left Sticky Document Viewer -->
              <aside class="doc-viewer-sticky" aria-label="Source document viewer">
                <div class="doc-tabs-bar" role="tablist" aria-label="Supporting documents">
                  ${claim.documents
                    .map(
                      (doc) => `
                        <button
                          type="button"
                          role="tab"
                          class="doc-tab-btn"
                          aria-selected="${doc.id === activeDoc?.id}"
                          data-action="select-preview-doc"
                          data-doc-id="${escapeHtml(doc.id)}"
                        >
                          ${escapeHtml(doc.filename)}
                        </button>
                      `
                    )
                    .join("")}
                </div>

                ${
                  activeDoc
                    ? `
                      <div class="synthetic-doc-sheet">
                        <div class="doc-sheet-meta">
                          <span>${escapeHtml(activeDoc.docClass)} · Simulated OCR</span>
                          <span>${escapeHtml(activeDoc.checksum)}</span>
                        </div>
                        ${activeDoc.ocrPreviewLines
                          .map((line) => {
                            const isFlag =
                              line.includes("BLANK") ||
                              line.includes("discrepancy") ||
                              line.includes("DUPLICATE") ||
                              line.includes("2026-11-08") ||
                              line.includes("2026-11-07");
                            return `<div class="doc-line ${isFlag ? "is-flagged-line" : ""}">${escapeHtml(line)}</div>`;
                          })
                          .join("")}
                      </div>
                    `
                    : `<div class="surface-panel supporting-text">No source document attached.</div>`
                }
              </aside>

              <!-- Right Extracted Data Panel (6 Collapsible Groups) -->
              <div class="review-groups-stack">
                ${sections
                  .map((sec) => {
                    const secFlagged = sec.fields.filter(
                      (f) => f.verificationStatus !== "Verified" && (f.confidence < 0.78 || f.verificationStatus === "Flagged" || !String(f.editableValue).trim())
                    ).length;
                    return `
                      <details class="review-group" open>
                        <summary>
                          <span>${escapeHtml(sec.title)}</span>
                          <span class="group-summary-right">
                            ${secFlagged > 0 ? `<span class="flag-indicator">${secFlagged} flagged</span>` : `<span>${sec.fields.length} field${sec.fields.length === 1 ? "" : "s"}</span>`}
                            <svg class="group-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                              <polyline points="6 9 12 15 18 9"/>
                            </svg>
                          </span>
                        </summary>
                        <div class="field-rows-container">
                          ${
                            sec.fields.length === 0 && sec.fallbackMeta
                              ? `<div class="field-row"><span class="supporting-text">${escapeHtml(sec.fallbackMeta)}</span></div>`
                              : sec.fields.map((f) => renderFieldRowHtml(f, validation)).join("")
                          }
                          ${
                            sec.includeLineItems
                              ? `
                                <div class="field-row">
                                  <div class="field-row-top">
                                    <span class="field-row-label">Itemized CPT / HCPCS charges</span>
                                    <span class="supporting-text" style="font-family:var(--font-mono);">
                                      Deterministic sum: $${validation.lineItemSum.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                                    </span>
                                  </div>
                                  <div class="table-wrapper">
                                    <table class="data-table">
                                      <thead>
                                        <tr>
                                          <th scope="col">Code</th>
                                          <th scope="col">Service</th>
                                          <th scope="col">Units</th>
                                          <th scope="col">Charge</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        ${claim.lineItems
                                          .map(
                                            (li) => `
                                              <tr>
                                                <th scope="row">${escapeHtml(li.code)}</th>
                                                <td>${escapeHtml(li.description)}</td>
                                                <td style="font-family:var(--font-mono);">${li.units}</td>
                                                <td style="font-family:var(--font-mono);">$${li.charge.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                                              </tr>
                                            `
                                          )
                                          .join("")}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              `
                              : ""
                          }
                        </div>
                      </details>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `
          : state.reviewSubTab === "validation"
          ? renderValidationSubTab(claim, validation)
          : state.reviewSubTab === "stages"
          ? renderStagesSubTab(claim)
          : renderAuditSubTab(claim)
      }
    </section>
  `;
}

function renderValidationSubTab(claim, validation) {
  const groups = [
    { title: "Missing information", items: validation.missingInformation, ok: "All required schema fields are populated." },
    { title: "Conflicting dates or identifiers", items: validation.conflictingDatesOrIds, ok: "No cross-document date or identifier conflicts detected." },
    { title: "Arithmetic inconsistencies in billing totals", items: validation.arithmeticInconsistencies, ok: `Stated total matches deterministic line-item sum ($${validation.lineItemSum.toFixed(2)}).` },
    { title: "Duplicate document warnings", items: validation.duplicateDocuments, ok: "No duplicate supporting documents detected." }
  ];

  return `
    <div class="dashboard-split">
      <div class="review-groups-stack">
        ${groups
          .map(
            (g) => `
              <div class="surface-panel">
                <div class="section-header">
                  <h2 class="card-heading">${escapeHtml(g.title)}</h2>
                  <span class="supporting-text">${g.items.filter((i) => !i.resolved).length} unresolved</span>
                </div>
                ${
                  g.items.length === 0
                    ? `<p class="supporting-text" style="margin:0;">${escapeHtml(g.ok)}</p>`
                    : `<ul class="clean-list">
                        ${g.items
                          .map(
                            (issue) => `
                              <li class="clean-list-row" style="flex-direction:column;align-items:stretch;gap:0.45rem;">
                                <div style="display:flex;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;">
                                  <strong style="font-size:0.88rem;">${escapeHtml(issue.title)}</strong>
                                  <span class="${issue.resolved ? "verified-indicator" : "flag-indicator"}">${escapeHtml(issue.ruleCode)} · ${escapeHtml(issue.severity)}</span>
                                </div>
                                <p style="margin:0;font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(issue.explanation)}</p>
                                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
                                  <span class="supporting-text" style="font-family:var(--font-mono);">Sources: ${issue.supportingDocuments.map((d) => escapeHtml(d)).join(", ")}</span>
                                  ${
                                    issue.duplicateDocId && !issue.resolved
                                      ? `<button type="button" class="btn btn-destructive btn-sm" data-action="remove-claim-doc" data-doc-id="${escapeHtml(issue.duplicateDocId)}">Remove Duplicate</button>`
                                      : !issue.resolved
                                      ? `<button type="button" class="btn btn-secondary btn-sm" data-action="set-review-tab" data-tab="fields">Resolve Field</button>`
                                      : ""
                                  }
                                </div>
                              </li>
                            `
                          )
                          .join("")}
                      </ul>`
                }
              </div>
            `
          )
          .join("")}
      </div>

      <div class="surface-panel">
        <h2 class="card-heading" style="margin-block-end:0.75rem;">Reviewer notes</h2>
        <div class="form-field">
          <label class="form-label" for="reviewer-notes-textarea">Justification &amp; handoff notes</label>
          <textarea id="reviewer-notes-textarea" class="form-textarea" rows="6">${escapeHtml(claim.reviewerNotes || "")}</textarea>
        </div>
        <div style="margin-block-start:0.85rem;display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-primary btn-sm" data-action="save-reviewer-notes">Save Notes</button>
        </div>
      </div>
    </div>
  `;
}

function renderStagesSubTab(claim) {
  return `
    <div class="surface-panel">
      <div class="section-header">
        <div>
          <h2 class="card-heading">Document inventory &amp; pipeline stages</h2>
          <p class="section-note">Explicit state machine without simulated real-time progress bars</p>
        </div>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col">Filename</th>
              <th scope="col">Classification</th>
              <th scope="col">Confidence</th>
              <th scope="col">Size</th>
              <th scope="col">OCR Status</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            ${claim.documents
              .map(
                (doc) => `
                  <tr>
                    <th scope="row">${renderFilenameHtml(doc.filename)}</th>
                    <td>${escapeHtml(doc.docClass)}</td>
                    <td style="font-family:var(--font-mono);">${Math.round(doc.classificationConfidence * 100)}%</td>
                    <td style="font-family:var(--font-mono);">${formatFileSize(doc.fileSizeBytes)}</td>
                    <td class="supporting-text">${escapeHtml(doc.ocrStatus)}</td>
                    <td>
                      <button type="button" class="btn btn-destructive btn-sm" data-action="remove-claim-doc" data-doc-id="${escapeHtml(doc.id)}">Remove</button>
                    </td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAuditSubTab(claim) {
  return `
    <div class="surface-panel">
      <div class="section-header">
        <div>
          <h2 class="card-heading">Immutable audit history</h2>
          <p class="section-note">All automated flags, human edits, document removals, and verification sign-offs</p>
        </div>
      </div>
      <ul class="clean-list">
        ${claim.auditTrail
          .map(
            (entry) => `
              <li class="activity-row">
                <span class="activity-time">${escapeHtml(entry.timestamp)}</span>
                <div>
                  <div style="font-weight:500;font-size:0.84rem;">${escapeHtml(entry.actor)}</div>
                  <div class="supporting-text">${escapeHtml(entry.action)}</div>
                </div>
              </li>
            `
          )
          .join("")}
      </ul>
    </div>
  `;
}

/* ==========================================================================
   5. Reports (Structured Claim Summary & Export)
   ========================================================================== */
function renderReportsView() {
  const claim = getActiveClaim();
  const summary = buildStructuredClaimSummary(claim);

  return `
    <section class="view-fade-enter" aria-labelledby="reports-title">
      <div class="page-header">
        <div>
          <h1 id="reports-title" class="page-title">Claim Summary · ${escapeHtml(claim.id)}</h1>
          <p class="page-subtitle">${escapeHtml(summary.environmentNotice)}</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-ghost" data-action="export-summary-markdown">Export Markdown</button>
          <button type="button" class="btn btn-primary" data-action="export-summary-json">Export JSON</button>
        </div>
      </div>

      <div class="section-block dashboard-split">
        <div class="surface-panel">
          <h2 class="card-heading" style="margin-block-end:1rem;">Claim reference &amp; document inventory</h2>
          <dl style="display:grid;grid-template-columns:150px 1fr;gap:0.5rem 1rem;margin:0 0 1.25rem;font-size:0.875rem;">
            <dt class="supporting-text">Claim ID</dt><dd style="margin:0;font-family:var(--font-mono);">${escapeHtml(summary.claimReference.claimId)}</dd>
            <dt class="supporting-text">Synthetic patient</dt><dd style="margin:0;">${escapeHtml(summary.claimReference.patientName)}</dd>
            <dt class="supporting-text">Member ID</dt><dd style="margin:0;font-family:var(--font-mono);">${escapeHtml(summary.claimReference.memberId)}</dd>
            <dt class="supporting-text">Payer</dt><dd style="margin:0;">${escapeHtml(summary.claimReference.payerName)}</dd>
            <dt class="supporting-text">Review status</dt><dd style="margin:0;font-weight:500;">${escapeHtml(summary.claimReference.reviewStatus)}</dd>
          </dl>

          <ul class="clean-list">
            ${summary.documentInventory
              .map(
                (d) => `
                  <li class="clean-list-row">
                    ${renderFilenameHtml(d.filename)}
                    <span class="supporting-text">${escapeHtml(d.classification)}</span>
                  </li>
                `
              )
              .join("")}
          </ul>
        </div>

        <div class="surface-panel">
          <h2 class="card-heading" style="margin-block-end:1rem;">Validation &amp; human corrections</h2>
          <p class="supporting-text" style="margin-block:0 1rem;">
            Line-item sum: <strong style="color:var(--text-primary);font-family:var(--font-mono);">$${escapeHtml(summary.validationResults.deterministicLineItemSumUSD)}</strong> ·
            Outstanding issues: <strong style="color:var(--text-primary);">${summary.outstandingIssues.length}</strong> ·
            Human edits: <strong style="color:var(--text-primary);">${summary.humanCorrections.length}</strong>
          </p>

          ${
            summary.humanCorrections.length > 0
              ? `<ul class="clean-list" style="margin-block-end:1rem;">
                  ${summary.humanCorrections
                    .map(
                      (c) => `
                        <li class="clean-list-row">
                          <span style="font-size:0.84rem;">${escapeHtml(c.fieldName)}</span>
                          <span style="font-family:var(--font-mono);font-size:0.8rem;">
                            <del class="supporting-text">${escapeHtml(c.originalExtracted)}</del> &rarr; ${escapeHtml(c.correctedTo)}
                          </span>
                        </li>
                      `
                    )
                    .join("")}
                </ul>`
              : `<p class="supporting-text">No human field overrides recorded yet.</p>`
          }

          <div style="margin-block-start:1rem;padding-block-start:1rem;border-block-start:1px solid var(--border-subtle);">
            <div class="supporting-text" style="margin-block-end:0.35rem;">Reviewer notes</div>
            <p style="margin:0;font-size:0.85rem;color:var(--text-secondary);">${escapeHtml(summary.reviewerNotes)}</p>
          </div>
        </div>
      </div>

      <div class="surface-panel">
        <h2 class="card-heading" style="margin-block-end:1rem;">Extracted &amp; verified schema fields</h2>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Initial extracted</th>
                <th scope="col">Final value</th>
                <th scope="col">Confidence</th>
                <th scope="col">Source</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              ${summary.extractedInformation
                .map(
                  (f) => `
                    <tr>
                      <th scope="row">${escapeHtml(f.fieldName)}</th>
                      <td class="supporting-text" style="font-family:var(--font-mono);">${escapeHtml(f.initialExtractedValue)}</td>
                      <td style="font-family:var(--font-mono);font-weight:500;">${escapeHtml(f.finalValue)}</td>
                      <td style="font-family:var(--font-mono);">${escapeHtml(f.confidence)}</td>
                      <td class="supporting-text" style="font-family:var(--font-mono);">${escapeHtml(f.sourceDocument)}</td>
                      <td>${escapeHtml(f.verificationStatus)}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

/* ==========================================================================
   6. Settings (Modular AI Model-Provider Abstraction & Router)
   ========================================================================== */
function renderSettingsView() {
  const claim = getActiveClaim();
  const comparison = state.multiModelComparison;

  return `
    <section class="view-fade-enter" aria-labelledby="settings-title">
      <div class="page-header">
        <div>
          <h1 id="settings-title" class="page-title">Settings &amp; Model Architecture</h1>
          <p class="page-subtitle">
            Provider-agnostic routing across OCR, document classification, structured extraction, deterministic rules validation, and summarization. All API credentials remain strictly in backend environment variables.
          </p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" data-action="run-model-comparison">
            Run Synthetic Multi-Model Comparison
          </button>
        </div>
      </div>

      <!-- Routing Policy Selector -->
      <section class="section-block surface-panel">
        <div class="section-header">
          <div>
            <h2 class="section-heading">Model routing policy</h2>
            <p class="section-note">Defaults to local open-source models where practical; deterministic Python rules always execute without an LLM</p>
          </div>
        </div>
        <div class="kpi-grid-3">
          ${ROUTING_POLICIES.map(
            (p) => `
              <label class="surface-panel" style="cursor:pointer;border-color:${state.routerPolicy === p.id ? "var(--violet-border)" : "var(--border-subtle)"};background:${state.routerPolicy === p.id ? "var(--bg-elevated)" : "var(--bg-primary)"};">
                <div style="display:flex;align-items:center;gap:0.55rem;margin-block-end:0.45rem;">
                  <input type="radio" name="router-policy" value="${escapeHtml(p.id)}" ${state.routerPolicy === p.id ? "checked" : ""} data-action="change-router-policy">
                  <strong style="font-size:0.9rem;">${escapeHtml(p.label)}</strong>
                </div>
                <p class="supporting-text" style="margin:0;">${escapeHtml(p.description)}</p>
              </label>
            `
          ).join("")}
        </div>
      </section>

      <!-- Task Service Routing Table -->
      <section class="section-block surface-panel">
        <div class="section-header">
          <div>
            <h2 class="section-heading">Modular service routing</h2>
            <p class="section-note">Unconfigured providers explicitly report unavailable status and use a labelled demo fallback</p>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Backend Module</th>
                <th scope="col">Routed Provider</th>
                <th scope="col">Execution Status</th>
              </tr>
            </thead>
            <tbody>
              ${AI_SERVICES.map((svc) => {
                const route = resolveServiceRoute(svc.id, state.routerPolicy);
                return `
                  <tr>
                    <th scope="row">${escapeHtml(svc.name)}</th>
                    <td class="supporting-text" style="font-family:var(--font-mono);font-size:0.78rem;">${escapeHtml(svc.backendModule)}</td>
                    <td>${escapeHtml(route.providerName)}</td>
                    <td>
                      <span class="status-dot-label">
                        <span class="status-dot ${svc.deterministic ? "dot-ready" : "dot-flagged"}" aria-hidden="true"></span>
                        ${escapeHtml(route.executionMode)}
                      </span>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- Configured Providers Overview -->
      <section class="section-block surface-panel">
        <div class="section-header">
          <div>
            <h2 class="section-heading">Optional model providers</h2>
            <p class="section-note">Zero keys in frontend browser code · Credentials read from backend <code>.env</code></p>
          </div>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Provider</th>
                <th scope="col">Default Model</th>
                <th scope="col">Cost Profile</th>
                <th scope="col">Backend Env Var</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              ${AI_PROVIDERS.map(
                (prov) => `
                  <tr>
                    <th scope="row">${escapeHtml(prov.name)}</th>
                    <td style="font-family:var(--font-mono);font-size:0.8rem;">${escapeHtml(prov.defaultModel)}</td>
                    <td class="supporting-text">${escapeHtml(prov.costTier)}</td>
                    <td style="font-family:var(--font-mono);font-size:0.78rem;">${escapeHtml(prov.envVar)}</td>
                    <td class="supporting-text">${escapeHtml(prov.status)}</td>
                  </tr>
                `
              ).join("")}
            </tbody>
          </table>
        </div>
      </section>

      ${
        comparison
          ? `
            <section class="surface-panel">
              <div class="section-header">
                <div>
                  <h2 class="section-heading">Optional multi-model comparison · ${escapeHtml(comparison.sourceDocument)}</h2>
                  <p class="section-note">${escapeHtml(comparison.disclaimer)}</p>
                </div>
              </div>
              <div class="table-wrapper">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Provider</th>
                      <th scope="col">Status</th>
                      <th scope="col">Est. Latency</th>
                      <th scope="col">Cost</th>
                      <th scope="col">Extracted Total</th>
                      <th scope="col">Deterministic Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${comparison.candidates
                      .map(
                        (c) => `
                          <tr>
                            <th scope="row">${escapeHtml(c.provider)}</th>
                            <td class="supporting-text">${escapeHtml(c.status)}</td>
                            <td style="font-family:var(--font-mono);">${escapeHtml(c.estimatedLatency)}</td>
                            <td class="supporting-text">${escapeHtml(c.costEstimate)}</td>
                            <td style="font-family:var(--font-mono);">${escapeHtml(c.extractedTotal)}</td>
                            <td class="supporting-text">${escapeHtml(c.flagDetected)}</td>
                          </tr>
                        `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </section>
          `
          : ""
      }
    </section>
  `;
}

/* ==========================================================================
   Subtle 3D Tilt (Dashboard KPI Cards Only) & Scroll-Triggered Reveals
   ========================================================================== */
function bindSubtleTiltCards() {
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
  if (!window.matchMedia("(hover: hover)").matches) return;

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      // Maximum 2.5 degrees restrained tilt
      const tiltY = (px * 5).toFixed(2);
      const tiltX = (-py * 5).toFixed(2);
      card.style.setProperty("--tilt-x", `${tiltX}deg`);
      card.style.setProperty("--tilt-y", `${tiltY}deg`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });
}

function bindScrollReveals() {
  const items = document.querySelectorAll(".reveal-item");
  if (items.length === 0) return;

  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08 }
  );

  items.forEach((el) => observer.observe(el));
}

function bindUploadDropzoneEvents() {
  const dropzone = document.getElementById("claim-dropzone");
  const fileInput = document.getElementById("claim-file-input");
  if (!dropzone || !fileInput) return;

  function syncDraftInputs() {
    state.uploadDraft.patientName = document.getElementById("draft-patient-name")?.value || state.uploadDraft.patientName;
    state.uploadDraft.memberId = document.getElementById("draft-member-id")?.value || state.uploadDraft.memberId;
    state.uploadDraft.category = document.getElementById("draft-category")?.value || state.uploadDraft.category;
    state.uploadDraft.payerName = document.getElementById("draft-payer")?.value || state.uploadDraft.payerName;
    state.uploadDraft.primaryIcd10 = document.getElementById("draft-icd10")?.value || state.uploadDraft.primaryIcd10;
    state.uploadDraft.serviceDate = document.getElementById("draft-service-date")?.value || state.uploadDraft.serviceDate;
    state.uploadDraft.dischargeDate = document.getElementById("draft-discharge-date")?.value || state.uploadDraft.dischargeDate;
    state.uploadDraft.priorAuth = document.getElementById("draft-prior-auth")?.value ?? state.uploadDraft.priorAuth;
  }

  function handleIncomingFiles(fileList) {
    syncDraftInputs();
    state.uploadDraft.uploadError = null;
    for (const file of Array.from(fileList)) {
      const check = validateUploadedFile(file);
      if (!check.valid) {
        state.uploadDraft.uploadError = check.error;
        showToast(check.error);
      } else {
        state.uploadDraft.files.push({
          name: file.name,
          size: file.size,
          type: file.type,
          status: "Validated"
        });
      }
    }
    renderApp();
  }

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", (e) => {
    if (e.target.files?.length) handleIncomingFiles(e.target.files);
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragover");
    if (e.dataTransfer?.files?.length) handleIncomingFiles(e.dataTransfer.files);
  });
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ==========================================================================
   Main Render & Delegated Interactions
   ========================================================================== */
function renderApp() {
  syncSidebarNav();
  const root = document.getElementById("app-view-root");
  if (!root) return;

  switch (state.currentView) {
    case "overview":
      root.innerHTML = renderOverviewView();
      bindSubtleTiltCards();
      break;
    case "claims":
      root.innerHTML = renderAllClaimsView();
      break;
    case "new-claim":
      root.innerHTML = renderNewClaimView();
      bindUploadDropzoneEvents();
      break;
    case "review-queue":
      root.innerHTML = renderClaimReviewView();
      document.getElementById("review-claim-switcher")?.addEventListener("change", (e) => {
        state.activeClaimId = e.target.value;
        state.activeDocumentId = null;
        renderApp();
      });
      break;
    case "reports":
      root.innerHTML = renderReportsView();
      break;
    case "settings":
      root.innerHTML = renderSettingsView();
      break;
    default:
      root.innerHTML = renderOverviewView();
      bindSubtleTiltCards();
  }

  bindScrollReveals();
}

function setupGlobalActions() {
  document.querySelectorAll("#desktop-nav-list .nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.getAttribute("data-nav") || "overview"));
  });

  document.getElementById("brand-home-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    navigateTo("overview");
  });

  const root = document.getElementById("app-view-root");
  root?.addEventListener("change", (event) => {
    const target = event.target.closest("[data-action='change-router-policy']");
    if (target) {
      state.routerPolicy = target.value;
      renderApp();
      showToast(`Model routing policy updated to "${target.value}".`);
    }
  });

  root?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) return;

    const action = btn.getAttribute("data-action");
    const activeClaim = getActiveClaim();

    if (action === "go-view") {
      navigateTo(btn.getAttribute("data-target") || "overview");
      return;
    }

    if (action === "inspect-claim") {
      navigateTo(btn.getAttribute("data-dest") || "review-queue", btn.getAttribute("data-claim-id"), "fields");
      return;
    }

    if (action === "set-review-tab") {
      state.reviewSubTab = btn.getAttribute("data-tab") || "fields";
      renderApp();
      return;
    }

    if (action === "reset-demo-data") {
      state.claims = structuredClone(INITIAL_SYNTHETIC_CLAIMS);
      state.activeClaimId = state.claims[0].id;
      persistClaims();
      renderApp();
      showToast("Reset synthetic demo dataset.");
      return;
    }

    if (action === "remove-draft-file") {
      const idx = Number(btn.getAttribute("data-file-index"));
      if (Number.isInteger(idx) && idx >= 0) {
        state.uploadDraft.files.splice(idx, 1);
        renderApp();
      }
      return;
    }

    if (action === "restore-preset-files") {
      state.uploadDraft.files = [
        { name: "ub04_appendectomy_ledger_9012.pdf", size: 1245184, type: "application/pdf", status: "Ready (Simulated)" },
        { name: "discharge_summary_thorne_signed.pdf", size: 762880, type: "application/pdf", status: "Ready (Simulated)" },
        { name: "payer_id_card_thorne_front.png", size: 389120, type: "image/png", status: "Ready (Simulated)" }
      ];
      state.uploadDraft.uploadError = null;
      renderApp();
      return;
    }

    if (action === "add-sample-duplicate-file") {
      state.uploadDraft.files.push({
        name: "ub04_appendectomy_ledger_9012_copy.pdf",
        size: 1245184,
        type: "application/pdf",
        status: "Duplicate Test"
      });
      renderApp();
      showToast("Added duplicate test file for deterministic deduplication check.");
      return;
    }

    if (action === "submit-new-claim") {
      const patientName = document.getElementById("draft-patient-name")?.value?.trim() || state.uploadDraft.patientName;
      const memberId = document.getElementById("draft-member-id")?.value?.trim() || state.uploadDraft.memberId;
      const category = document.getElementById("draft-category")?.value || state.uploadDraft.category;
      const payerName = document.getElementById("draft-payer")?.value?.trim() || state.uploadDraft.payerName;
      const primaryIcd10 = document.getElementById("draft-icd10")?.value?.trim() || "K35.80";
      const serviceDate = document.getElementById("draft-service-date")?.value || "2026-11-14";
      const dischargeDate = document.getElementById("draft-discharge-date")?.value || "2026-11-17";
      const priorAuth = document.getElementById("draft-prior-auth")?.value?.trim() || "";

      if (state.uploadDraft.files.length === 0) {
        state.uploadDraft.uploadError = "Stage at least one PDF, JPG, or PNG supporting file first.";
        renderApp();
        return;
      }

      const newClaimId = `CLM-2026-${Math.floor(8500 + Math.random() * 490)}`;
      const ctx = {
        patientName: patientName.startsWith("SYNTHETIC-PT:") ? patientName : `SYNTHETIC-PT: ${patientName}`,
        memberId,
        payerName,
        category,
        serviceDate,
        dischargeDate,
        primaryIcd10,
        priorAuth
      };

      const simulatedDocs = state.uploadDraft.files.map((f, i) => buildSimulatedOcrRecord(f, ctx, i));
      const { lineItems, extractedFields } = mapOcrToClaimSchema(ctx, simulatedDocs);

      const newClaim = {
        id: newClaimId,
        patientName: ctx.patientName,
        patientDob: "1981-05-19",
        memberId: ctx.memberId,
        payerName: ctx.payerName,
        category: ctx.category,
        providerFacility: "Cascadia Regional Medical Center",
        providerNpi: "1497820194",
        createdAt: getFormattedTimestamp(),
        processingMinutes: 285,
        currentStageIndex: 5,
        status: "Flagged for Review",
        reviewerNotes: "Newly ingested synthetic demo claim. Verify low-confidence fields before sign-off.",
        documents: simulatedDocs,
        lineItems,
        extractedFields,
        pipelineErrors: [],
        auditTrail: [
          {
            timestamp: getFormattedTimestamp(),
            actor: "System (Simulated Ingestion)",
            action: `Ingested ${simulatedDocs.length} synthetic documents and ran deterministic validation.`,
            type: "system"
          }
        ]
      };

      state.claims.unshift(newClaim);
      persistClaims();
      navigateTo("review-queue", newClaimId, "fields");
      showToast(`Created ${newClaimId} (Simulated OCR & deterministic validation complete).`);
      return;
    }

    if (action === "select-preview-doc") {
      state.activeDocumentId = btn.getAttribute("data-doc-id");
      renderApp();
      return;
    }

    if (action === "focus-source-doc") {
      const filename = btn.getAttribute("data-doc-filename");
      const targetDoc = activeClaim.documents.find((d) => d.filename === filename);
      if (targetDoc) {
        state.activeDocumentId = targetDoc.id;
        renderApp();
        showToast(`Focused source document "${filename}".`);
      }
      return;
    }

    if (action === "apply-suggested-val") {
      const fieldId = btn.getAttribute("data-field-id");
      const suggested = btn.getAttribute("data-suggested");
      const res = saveFieldCorrection(activeClaim, fieldId, suggested);
      persistClaims();
      renderApp();
      showToast(res.message);
      return;
    }

    if (action === "save-field-correction") {
      const fieldId = btn.getAttribute("data-field-id");
      const val = document.getElementById(`input-${fieldId}`)?.value ?? "";
      const res = saveFieldCorrection(activeClaim, fieldId, val);
      persistClaims();
      renderApp();
      showToast(res.message);
      return;
    }

    if (action === "mark-field-verified") {
      const fieldId = btn.getAttribute("data-field-id");
      const inputEl = document.getElementById(`input-${fieldId}`);
      if (inputEl) {
        const field = activeClaim.extractedFields.find((f) => f.id === fieldId);
        if (field && inputEl.value.trim() !== field.editableValue) {
          saveFieldCorrection(activeClaim, fieldId, inputEl.value.trim());
        }
      }
      const res = markFieldVerified(activeClaim, fieldId);
      persistClaims();
      renderApp();
      showToast(res.message);
      return;
    }

    if (action === "remove-claim-doc") {
      const docId = btn.getAttribute("data-doc-id");
      const res = removeClaimDocument(activeClaim, docId);
      persistClaims();
      renderApp();
      showToast(res.message);
      return;
    }

    if (action === "save-reviewer-notes") {
      const textarea = document.getElementById("reviewer-notes-textarea");
      if (textarea) {
        activeClaim.reviewerNotes = textarea.value.trim();
        activeClaim.auditTrail.unshift({
          timestamp: getFormattedTimestamp(),
          actor: "M. Lin, CPC (Human Reviewer)",
          action: "Updated reviewer justification notes.",
          type: "verified"
        });
        persistClaims();
        renderApp();
        showToast("Reviewer notes saved.");
      }
      return;
    }

    if (action === "mark-claim-reviewed") {
      const res = markClaimReviewed(activeClaim);
      persistClaims();
      renderApp();
      showToast(res.message);
      if (res.success) navigateTo("reports");
      return;
    }

    if (action === "run-model-comparison") {
      state.multiModelComparison = runSyntheticMultiModelComparison(activeClaim);
      renderApp();
      showToast("Generated labelled simulated multi-model comparison on synthetic test document.");
      return;
    }

    if (action === "export-summary-json") {
      const summary = buildStructuredClaimSummary(activeClaim);
      downloadFile(
        `${activeClaim.id.toLowerCase()}_claimready_summary.json`,
        JSON.stringify(summary, null, 2),
        "application/json"
      );
      showToast(`Exported ${activeClaim.id} JSON summary.`);
      return;
    }

    if (action === "export-summary-markdown") {
      const s = buildStructuredClaimSummary(activeClaim);
      const md = [
        `# ClaimReady Summary — ${s.claimReference.claimId}`,
        `> ${s.environmentNotice}`,
        ``,
        `- **Synthetic Patient:** ${s.claimReference.patientName}`,
        `- **Member ID:** ${s.claimReference.memberId}`,
        `- **Payer:** ${s.claimReference.payerName}`,
        `- **Review Status:** ${s.claimReference.reviewStatus}`,
        `- **Deterministic Line-Item Sum:** $${s.validationResults.deterministicLineItemSumUSD}`,
        `- **Outstanding Issues:** ${s.outstandingIssues.length}`,
        ``,
        `## Extracted Fields`,
        ...s.extractedInformation.map(
          (f) => `- **${f.fieldName}:** ${f.finalValue} (${f.confidence}, ${f.sourceDocument}, ${f.verificationStatus})`
        ),
        ``,
        `## Reviewer Notes`,
        s.reviewerNotes
      ].join("\n");
      downloadFile(`${activeClaim.id.toLowerCase()}_claimready_report.md`, md, "text/markdown");
      showToast(`Exported ${activeClaim.id} Markdown report.`);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupThemeToggle();
  setupMobileDrawer();
  setupGlobalSearch();
  setupGlobalActions();
  renderApp();
});
