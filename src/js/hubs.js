import { renderApprovals } from './approvals.js';
import { renderBuildingRegistration, renderBuildingsList } from './buildings.js';
import { renderComplaints } from './complaints.js';
import { getActiveDistrict, STRUCTURAL_CONDITIONS } from './config.js';
import { renderBudget, renderContractors, renderWorkProgress } from './contractors.js';
import {
  formatDisplayDate,
  formatINR,
  getDistrictBuildings,
  getDistrictDemolitions,
  getDistrictInspections,
  getDistrictReconstructions
} from './data.js';
import { renderDemolitionPage } from './demolition.js';
import { renderInspections } from './inspections.js';
import { openLifecycleUpdateModal, renderLifecyclePage } from './lifecycle.js';
import { renderMaintenanceScheduling } from './maintenance.js';
import { renderDistrictMap } from './map.js';
import { renderReconstructionPage } from './reconstruction.js';
import { renderReports, renderSettings, renderUsersPage } from './reports.js';
import { bindBreadcrumbEvents, escapeHTML, refreshIcons, renderBadge, renderBreadcrumbs } from './ui.js';

function renderModuleTabShell(container, tabs, activeTabId, onSelectTab) {
  container.innerHTML = `
    <div class="module-tabs-bar no-print" role="tablist">
      ${tabs
        .map(
          (t) => `
        <button
          type="button"
          class="module-tab-btn ${activeTabId === t.id ? 'active' : ''}"
          data-hub-tab="${t.id}"
          role="tab"
          aria-selected="${activeTabId === t.id ? 'true' : 'false'}"
        >
          <i data-lucide="${t.icon}" style="width:15px;height:15px;"></i>
          <span>${escapeHTML(t.label)}</span>
        </button>
      `
        )
        .join('')}
    </div>
    <div id="hub-tab-outlet"></div>
  `;
  refreshIcons();

  container.querySelectorAll('.module-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => onSelectTab(btn.getAttribute('data-hub-tab')));
  });

  return document.getElementById('hub-tab-outlet');
}

export function renderBuildingsHub(container, db, user, activeTab, setTab, navigate, viewBuilding) {
  const tabs = [
    { id: 'registry', label: 'Building Registry', icon: 'building-2' },
    { id: 'register', label: 'Register Building', icon: 'plus-square' },
    { id: 'lifecycle', label: 'Lifecycle Overview', icon: 'layers' },
    { id: 'condition', label: 'Structural Condition', icon: 'shield-alert' },
    { id: 'history', label: 'Building History', icon: 'history' },
    { id: 'map', label: 'GIS Map', icon: 'map-pin' }
  ];

  const outlet = renderModuleTabShell(container, tabs, activeTab, setTab);

  switch (activeTab) {
    case 'register':
      renderBuildingRegistration(outlet, db, user, navigate);
      break;
    case 'lifecycle':
      renderLifecyclePage(outlet, db, user, navigate, viewBuilding);
      break;
    case 'condition':
      renderStructuralConditionTab(outlet, db, user, navigate, viewBuilding);
      break;
    case 'history':
      renderBuildingHistoryTab(outlet, db, navigate, viewBuilding);
      break;
    case 'map':
      renderDistrictMap(outlet, db, navigate, viewBuilding);
      break;
    case 'registry':
    default:
      renderBuildingsList(outlet, db, user, navigate, viewBuilding);
  }
}

function renderStructuralConditionTab(container, db, user, navigate, viewBuilding) {
  const dist = getActiveDistrict();
  let condFilter = 'All';

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const counts = {};
    STRUCTURAL_CONDITIONS.forEach((c) => (counts[c] = 0));
    buildings.forEach((b) => {
      counts[b.structuralCondition] = (counts[b.structuralCondition] || 0) + 1;
    });

    const filtered = buildings.filter((b) => condFilter === 'All' || b.structuralCondition === condFilter);

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Structural Condition' }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Structural Condition Overview</h1>
          <p class="page-subtitle">Assessment classification across all registered government buildings in ${escapeHTML(dist.name)}</p>
        </div>
      </div>

      <div class="summary-grid">
        ${STRUCTURAL_CONDITIONS.map((cond) => {
          const accent =
            cond === 'Good'
              ? 'accent-green'
              : cond === 'Satisfactory'
                ? 'accent-blue'
                : cond === 'Needs Maintenance'
                  ? 'accent-gold'
                  : 'accent-red';
          return `
            <div class="summary-card ${accent}" data-cond-card="${escapeHTML(cond)}">
              <div>
                <div class="summary-label">${escapeHTML(cond)}</div>
                <div class="summary-value">${counts[cond] || 0}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="filter-bar">
        <select class="form-control" id="sc-cond-filter">
          <option value="All">All Conditions</option>
          ${STRUCTURAL_CONDITIONS.map((c) => `<option value="${escapeHTML(c)}" ${condFilter === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building ID &amp; Name</th>
                <th>Taluk</th>
                <th>Structural System</th>
                <th>Last Inspection</th>
                <th>Condition</th>
                <th>Lifecycle Stage</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (b) => `
                <tr>
                  <td>
                    <a href="#p" class="sc-view-btn" data-id="${escapeHTML(b.id)}"><strong>${escapeHTML(b.id)}</strong></a>
                    <div style="font-size:12px;">${escapeHTML(b.name)}</div>
                  </td>
                  <td>${escapeHTML(b.taluk)}</td>
                  <td style="font-size:12px;">${escapeHTML(b.structuralSystem || 'RCC Framed Structure')}</td>
                  <td>${formatDisplayDate(b.lastStructuralInspectionDate)}</td>
                  <td>${renderBadge(b.structuralCondition)}</td>
                  <td>${renderBadge(b.lifecycleStage)}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm sc-upd-btn" data-id="${escapeHTML(b.id)}">Update</button>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();
    bindBreadcrumbEvents(container, navigate);

    document.getElementById('sc-cond-filter')?.addEventListener('change', (e) => {
      condFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('[data-cond-card]').forEach((card) => {
      card.addEventListener('click', () => {
        condFilter = card.getAttribute('data-cond-card');
        draw();
      });
    });

    container.querySelectorAll('.sc-view-btn').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        viewBuilding(el.getAttribute('data-id'), 'inspections');
      });
    });

    container.querySelectorAll('.sc-upd-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLifecycleUpdateModal(btn.getAttribute('data-id'), db, user, draw);
      });
    });
  };

  draw();
}

function renderBuildingHistoryTab(container, db, navigate, viewBuilding) {
  const dist = getActiveDistrict();
  const buildings = getDistrictBuildings(db);
  const bIds = new Set(buildings.map((b) => b.id));
  const history = (db.maintenanceHistory || []).filter((h) => bIds.has(h.buildingId));
  const demolitions = getDistrictDemolitions(db);
  const reconstructions = getDistrictReconstructions(db);

  container.innerHTML = `
    ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Building History' }])}
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHTML(dist.name)} District — Building Maintenance &amp; Lifecycle History</h1>
        <p class="page-subtitle">Permanent log of completed maintenance, demolitions, and reconstructions across ${escapeHTML(dist.name)} assets</p>
      </div>
    </div>

    <div class="card" style="margin-bottom:18px;">
      <div class="card-header"><h3 class="card-title">Completed Maintenance History (${history.length})</h3></div>
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Date</th><th>Building</th><th>Category</th><th>Cost</th><th>Contractor</th><th>Verified By</th><th>Remarks</th></tr></thead>
          <tbody>
            ${
              history.length === 0
                ? '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">No historical records found.</td></tr>'
                : history
                    .map((h) => {
                      const b = buildings.find((x) => x.id === h.buildingId);
                      return `
                        <tr>
                          <td style="white-space:nowrap;">${formatDisplayDate(h.completedDate)}</td>
                          <td><a href="#h" class="hist-bldg-link" data-id="${escapeHTML(h.buildingId)}"><strong>${escapeHTML(b?.name || h.buildingId)}</strong></a></td>
                          <td>${escapeHTML(h.category)}</td>
                          <td>${formatINR(h.cost)}</td>
                          <td>${escapeHTML(h.contractorName)}</td>
                          <td>${escapeHTML(h.verifiedBy)}</td>
                          <td>${escapeHTML(h.remarks)}</td>
                        </tr>`;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h3 class="card-title">Demolition &amp; Reconstruction Lineage (${demolitions.length + reconstructions.length})</h3></div>
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>Record ID</th><th>Type</th><th>Building ID</th><th>Status</th><th>Summary</th></tr></thead>
          <tbody>
            ${demolitions
              .map(
                (d) => `
              <tr>
                <td><strong>${escapeHTML(d.id)}</strong></td>
                <td>Demolition</td>
                <td><a href="#d" class="hist-bldg-link" data-id="${escapeHTML(d.buildingId)}"><strong>${escapeHTML(d.buildingId)}</strong></a></td>
                <td>${renderBadge(d.approvalStatus)}</td>
                <td>${escapeHTML(d.justification)}</td>
              </tr>`
              )
              .join('')}
            ${reconstructions
              .map(
                (r) => `
              <tr>
                <td><strong>${escapeHTML(r.id)}</strong></td>
                <td>Reconstruction (${r.progress}%)</td>
                <td><a href="#r" class="hist-bldg-link" data-id="${escapeHTML(r.originalBuildingId)}"><strong>${escapeHTML(r.originalBuildingId)}</strong></a></td>
                <td>${renderBadge(r.tenderStatus)}</td>
                <td>${escapeHTML(r.proposedBuildingType)} (${r.proposedFloors} Floors) &bull; ${escapeHTML(r.contractorName)}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  refreshIcons();
  bindBreadcrumbEvents(container, navigate);

  container.querySelectorAll('.hist-bldg-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      viewBuilding(el.getAttribute('data-id'), 'overview');
    });
  });
}

export function renderMaintenanceHub(container, db, user, activeTab, setTab, navigate, viewBuilding) {
  const tabs = [
    { id: 'scheduling', label: 'Maintenance Scheduling', icon: 'calendar-clock' },
    { id: 'upcoming', label: 'Upcoming Maintenance', icon: 'clock' },
    { id: 'overdue', label: 'Overdue Maintenance', icon: 'alert-triangle' },
    { id: 'inspections', label: 'Structural Inspections', icon: 'clipboard-check' },
    { id: 'insp-history', label: 'Inspection History', icon: 'history' }
  ];

  const outlet = renderModuleTabShell(container, tabs, activeTab, setTab);

  switch (activeTab) {
    case 'upcoming':
      renderMaintenanceScheduling(outlet, db, user, 'UpcomingGroup', navigate);
      break;
    case 'overdue':
      renderMaintenanceScheduling(outlet, db, user, 'Overdue', navigate);
      break;
    case 'inspections':
      renderInspections(outlet, db, user, navigate);
      break;
    case 'insp-history':
      renderInspectionHistoryTab(outlet, db, navigate, viewBuilding);
      break;
    case 'scheduling':
    default:
      renderMaintenanceScheduling(outlet, db, user, 'All', navigate);
  }
}

function renderInspectionHistoryTab(container, db, navigate, viewBuilding) {
  const dist = getActiveDistrict();
  const buildings = getDistrictBuildings(db);
  const inspections = getDistrictInspections(db);

  container.innerHTML = `
    ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Inspection History' }])}
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHTML(dist.name)} District — Structural Inspection History</h1>
        <p class="page-subtitle">Permanent chronological structural audit log across all ${escapeHTML(dist.name)} buildings</p>
      </div>
    </div>
    <div class="card">
      <div class="table-responsive">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Date</th><th>Building</th><th>Inspector</th><th>Condition</th><th>Action Recommended</th><th>Approval</th></tr></thead>
          <tbody>
            ${inspections
              .map((i) => {
                const b = buildings.find((x) => x.id === i.buildingId);
                return `
                  <tr>
                    <td><strong>${escapeHTML(i.id)}</strong></td>
                    <td style="white-space:nowrap;">${formatDisplayDate(i.inspectionDate)}</td>
                    <td><a href="#ih" class="ih-bldg-link" data-id="${escapeHTML(i.buildingId)}"><strong>${escapeHTML(b?.name || i.buildingId)}</strong></a></td>
                    <td>${escapeHTML(i.inspectorName)}</td>
                    <td>${renderBadge(i.structuralCondition)}</td>
                    <td>${escapeHTML(i.recommendedAction)}</td>
                    <td>${renderBadge(i.approvalStatus || 'Pending Review')}</td>
                  </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  refreshIcons();
  bindBreadcrumbEvents(container, navigate);

  container.querySelectorAll('.ih-bldg-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      viewBuilding(el.getAttribute('data-id'), 'inspections');
    });
  });
}

export function renderProjectsHub(container, db, user, activeTab, setTab, navigate, viewBuilding) {
  const tabs = [
    { id: 'renovation', label: 'Renovation Projects', icon: 'wrench' },
    { id: 'demolition', label: 'Demolition Management', icon: 'hammer' },
    { id: 'reconstruction', label: 'Reconstruction Projects', icon: 'hard-hat' },
    { id: 'contractors', label: 'Contractor Management', icon: 'users' },
    { id: 'budget', label: 'Budget & Expenditure', icon: 'indian-rupee' }
  ];

  const outlet = renderModuleTabShell(container, tabs, activeTab, setTab);

  switch (activeTab) {
    case 'demolition':
      renderDemolitionPage(outlet, db, user, navigate, viewBuilding);
      break;
    case 'reconstruction':
      renderReconstructionPage(outlet, db, user, navigate, viewBuilding);
      break;
    case 'contractors':
      renderContractors(outlet, db, user, navigate);
      break;
    case 'budget':
      renderBudget(outlet, db, user, navigate);
      break;
    case 'renovation':
    default:
      renderWorkProgress(outlet, db, user, navigate);
  }
}

export function renderRequestsHub(container, db, user, activeTab, setTab, navigate) {
  const tabs = [
    { id: 'complaints', label: 'Repair Complaints & Requests', icon: 'file-warning' },
    { id: 'workflow', label: 'Approval Workflow', icon: 'check-square' },
    { id: 'pending', label: 'Pending Approvals', icon: 'clock' },
    { id: 'completed', label: 'Completed Approvals', icon: 'check-circle-2' }
  ];

  const outlet = renderModuleTabShell(container, tabs, activeTab, setTab);

  switch (activeTab) {
    case 'workflow':
      renderApprovals(outlet, db, user, navigate, 'All');
      break;
    case 'pending':
      renderApprovals(outlet, db, user, navigate, 'Pending');
      break;
    case 'completed':
      renderApprovals(outlet, db, user, navigate, 'Completed');
      break;
    case 'complaints':
    default:
      renderComplaints(outlet, db, user, navigate);
  }
}

export function renderReportsAdminHub(container, db, user, activeTab, setTab, navigate, onDBReset) {
  const tabs = [
    { id: 'rep-buildings', label: 'Building Reports', icon: 'building-2' },
    { id: 'rep-maintenance', label: 'Maintenance Reports', icon: 'calendar-clock' },
    { id: 'rep-lifecycle', label: 'Lifecycle Reports', icon: 'layers' },
    { id: 'rep-expenditure', label: 'Expenditure Reports', icon: 'indian-rupee' },
    { id: 'users', label: 'User Management', icon: 'user-cog' },
    { id: 'settings', label: 'Settings & Thresholds', icon: 'settings' }
  ];

  const outlet = renderModuleTabShell(container, tabs, activeTab, setTab);

  switch (activeTab) {
    case 'rep-maintenance':
      renderReports(outlet, db, navigate, 'schedules', ['schedules', 'overdue', 'complaints']);
      break;
    case 'rep-lifecycle':
      renderReports(outlet, db, navigate, 'lifecycle', ['lifecycle', 'demolition_recon']);
      break;
    case 'rep-expenditure':
      renderReports(outlet, db, navigate, 'expenditure', ['expenditure', 'renovation']);
      break;
    case 'users':
      renderUsersPage(outlet, db, user, navigate);
      break;
    case 'settings':
      renderSettings(outlet, db, user, navigate, onDBReset);
      break;
    case 'rep-buildings':
    default:
      renderReports(outlet, db, navigate, 'building_inv', ['building_inv', 'taluk_details']);
  }
}
