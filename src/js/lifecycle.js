import {
  DEFAULT_SERVICE_LIFE_BY_CATEGORY,
  getActiveDistrict,
  LIFECYCLE_STAGES,
  STRUCTURAL_CONDITIONS
} from './config.js';
import {
  calculateBuildingAge,
  calculateEndOfLifeDate,
  calculateRemainingServiceLife,
  formatDisplayDate,
  getDistrictBuildings,
  getEndOfLifeWarningLevel,
  getStructuralInspectionStatus,
  logActivity,
  saveDB
} from './data.js';
import {
  bindBreadcrumbEvents,
  escapeHTML,
  openModal,
  refreshIcons,
  renderBadge,
  renderBreadcrumbs,
  showToast
} from './ui.js';

export function renderLifecycleTimelineHTML(building) {
  const currentIdx = LIFECYCLE_STAGES.indexOf(building.lifecycleStage);
  return `
    <div class="lifecycle-stepper">
      ${LIFECYCLE_STAGES.map((stage, idx) => {
        const cls = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : '';
        return `
          <div class="lifecycle-step ${cls}">
            <div class="lifecycle-step-num">Stage ${idx + 1}</div>
            <div>${escapeHTML(stage)}</div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function renderLifecyclePage(container, db, user, navigate, onViewBuilding) {
  const dist = getActiveDistrict();
  const reminderDays = db.settings?.reminderDays ?? 30;
  const warnYrs = db.settings?.eolWarningYears ?? 5;
  const critYrs = db.settings?.eolCriticalYears ?? 2;

  let searchQ = '';
  let stageFilter = 'All';
  let alertFilter = 'All';
  let sortCol = 'remainingYears';
  let sortAsc = true;

  const draw = () => {
    const q = searchQ.trim().toLowerCase();
    const buildings = getDistrictBuildings(db).map((b) => {
      const age = calculateBuildingAge(b);
      const eolDate =
        b.estimatedEndOfLifeDate ||
        calculateEndOfLifeDate(b.constructionDate, b.yearOfConstruction, b.expectedServiceLifeYears);
      const remainingYears = calculateRemainingServiceLife(b) ?? 999;
      const eolAlert = getEndOfLifeWarningLevel(b, db.settings);
      const inspStatus = getStructuralInspectionStatus(b, reminderDays);
      return {
        ...b,
        age,
        eolDate,
        remainingYears,
        eolAlert,
        inspStatus
      };
    });

    const approachingCount = buildings.filter((b) => b.eolAlert.isApproaching).length;
    const inspDueCount = buildings.filter((b) => ['Due Soon', 'Overdue'].includes(b.inspStatus)).length;
    const reviewOrDemCount = buildings.filter((b) =>
      ['End-of-Life Review', 'Demolition Recommended', 'Demolition Approval Pending'].includes(b.lifecycleStage)
    ).length;

    const filtered = buildings
      .filter((b) => {
        if (q && !b.name.toLowerCase().includes(q) && !b.id.toLowerCase().includes(q) && !b.taluk.toLowerCase().includes(q)) {
          return false;
        }
        if (stageFilter !== 'All' && b.lifecycleStage !== stageFilter) return false;
        if (alertFilter === 'Approaching' && !b.eolAlert.isApproaching) return false;
        if (alertFilter === 'InspectionDue' && !['Due Soon', 'Overdue'].includes(b.inspStatus)) return false;
        return true;
      })
      .sort((a, b) => {
        const va = a[sortCol];
        const vb = b[sortCol];
        if (typeof va === 'number' && typeof vb === 'number') {
          return sortAsc ? va - vb : vb - va;
        }
        return sortAsc
          ? String(va || '').localeCompare(String(vb || ''))
          : String(vb || '').localeCompare(String(va || ''));
      });

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Building Lifecycle Management' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Building Lifecycle Management</h1>
          <p class="page-subtitle">
            Track building age, illustrative service life (${warnYrs} yr warning / ${critYrs} yr critical thresholds), structural condition &amp; 11 lifecycle stages
          </p>
        </div>
      </div>

      <div class="notice-box warning">
        <strong>Engineering Policy Notice:</strong> Estimated End-of-Service-Life dates are <strong>planning indicators only</strong>, NOT automatic demolition triggers. Age alone never marks a building unsafe or demolished; physical structural assessment and authorized administrative approval are mandatory.
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <div>
            <div class="summary-label">Total Tracked Assets</div>
            <div class="summary-value">${buildings.length}</div>
            <div class="summary-hint">${escapeHTML(dist.name)} District</div>
          </div>
          <div class="summary-icon"><i data-lucide="layers" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-gold">
          <div>
            <div class="summary-label">Approaching End of Life</div>
            <div class="summary-value">${approachingCount}</div>
            <div class="summary-hint">Within ${warnYrs} yrs (Critical &le; ${critYrs} yrs)</div>
          </div>
          <div class="summary-icon"><i data-lucide="hourglass" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-red">
          <div>
            <div class="summary-label">Structural Inspections Due</div>
            <div class="summary-value">${inspDueCount}</div>
            <div class="summary-hint">Due soon or overdue</div>
          </div>
          <div class="summary-icon"><i data-lucide="shield-alert" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-blue">
          <div>
            <div class="summary-label">End-of-Life / Demolition Queue</div>
            <div class="summary-value">${reviewOrDemCount}</div>
            <div class="summary-hint">Under review or pending approval</div>
          </div>
          <div class="summary-icon"><i data-lucide="clipboard-list" style="width:19px;height:19px;"></i></div>
        </div>
      </div>

      <div class="filter-bar">
        <input type="text" class="form-control search-control" id="lc-search" placeholder="Search by Building ID, Name, or Taluk..." value="${escapeHTML(searchQ)}" />
        <select class="form-control" id="lc-stage-filter">
          <option value="All">All 11 Lifecycle Stages</option>
          ${LIFECYCLE_STAGES.map((st) => `<option value="${escapeHTML(st)}" ${stageFilter === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
        </select>
        <select class="form-control" id="lc-alert-filter">
          <option value="All" ${alertFilter === 'All' ? 'selected' : ''}>All Planning Thresholds</option>
          <option value="Approaching" ${alertFilter === 'Approaching' ? 'selected' : ''}>Approaching End-of-Life (&le; ${warnYrs} yrs)</option>
          <option value="InspectionDue" ${alertFilter === 'InspectionDue' ? 'selected' : ''}>Structural Inspection Due / Overdue</option>
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="id">Building</th>
                <th class="sortable" data-sort="age">Built / Age</th>
                <th class="sortable" data-sort="expectedServiceLifeYears">Service Life</th>
                <th class="sortable" data-sort="remainingYears">Est. End-of-Life &amp; Remaining</th>
                <th>Structural Condition</th>
                <th>Next Struct. Insp.</th>
                <th class="sortable" data-sort="lifecycleStage">Lifecycle Stage</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No buildings match your lifecycle filters.</td></tr>'
                  : filtered
                      .map(
                        (b) => `
                  <tr>
                    <td>
                      <strong>${escapeHTML(b.id)}</strong>
                      <div style="font-size:12px;font-weight:600;">${escapeHTML(b.name)}</div>
                      <div style="font-size:11px;color:var(--text-muted);">${escapeHTML(b.taluk)} Taluk &bull; ${escapeHTML(b.category)}</div>
                    </td>
                    <td style="white-space:nowrap;">
                      <div>${b.yearOfConstruction}</div>
                      <div style="font-size:11.5px;color:var(--text-secondary);"><strong>${b.age} yrs</strong></div>
                    </td>
                    <td>${b.expectedServiceLifeYears} yrs</td>
                    <td>
                      <div><strong>${formatDisplayDate(b.eolDate)}</strong></div>
                      <div style="font-size:11.5px;margin-top:2px;">
                        ${b.remainingYears < 0 ? `<span style="color:#991B1B;font-weight:700;">${Math.abs(b.remainingYears)} yrs past illustrative life</span>` : `${b.remainingYears} yrs remaining`}
                      </div>
                      <div style="margin-top:3px;">${renderBadge(b.eolAlert.badge)}</div>
                    </td>
                    <td>${renderBadge(b.structuralCondition)}</td>
                    <td style="white-space:nowrap;">
                      <div>${b.nextStructuralInspectionDate ? formatDisplayDate(b.nextStructuralInspectionDate) : '—'}</div>
                      <div style="margin-top:2px;">${renderBadge(b.inspStatus)}</div>
                    </td>
                    <td>${renderBadge(b.lifecycleStage)}</td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-sm lc-profile-btn" data-id="${escapeHTML(b.id)}">Profile</button>
                        <button type="button" class="btn btn-primary btn-sm lc-edit-btn" data-id="${escapeHTML(b.id)}">Stage / Life</button>
                      </div>
                    </td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();
    bindBreadcrumbEvents(container, navigate);

    document.getElementById('lc-search')?.addEventListener('input', (e) => {
      searchQ = e.target.value;
      draw();
      const inp = document.getElementById('lc-search');
      inp?.focus();
      inp?.setSelectionRange(searchQ.length, searchQ.length);
    });

    document.getElementById('lc-stage-filter')?.addEventListener('change', (e) => {
      stageFilter = e.target.value;
      draw();
    });

    document.getElementById('lc-alert-filter')?.addEventListener('change', (e) => {
      alertFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-sort');
        if (sortCol === col) sortAsc = !sortAsc;
        else {
          sortCol = col;
          sortAsc = true;
        }
        draw();
      });
    });

    container.querySelectorAll('.lc-profile-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        onViewBuilding(btn.getAttribute('data-id'), 'timeline');
      });
    });

    container.querySelectorAll('.lc-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLifecycleUpdateModal(btn.getAttribute('data-id'), db, user, draw);
      });
    });
  };

  draw();
}

export function openLifecycleUpdateModal(buildingId, db, user, onSaved) {
  const b = db.buildings.find((x) => x.id === buildingId);
  if (!b) return;
  const catDefault = DEFAULT_SERVICE_LIFE_BY_CATEGORY[b.category] || 50;

  openModal({
    title: `Update Lifecycle Parameters — ${b.id}`,
    large: true,
    bodyHTML: `
      ${renderLifecycleTimelineHTML(b)}
      <form id="lc-update-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Lifecycle Stage</label>
            <select class="form-control" id="lcu-stage">
              ${LIFECYCLE_STAGES.map((st) => `<option value="${escapeHTML(st)}" ${b.lifecycleStage === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Current Structural Condition</label>
            <select class="form-control" id="lcu-cond">
              ${STRUCTURAL_CONDITIONS.map((c) => `<option value="${escapeHTML(c)}" ${b.structuralCondition === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Expected Service Life (Years — Category Default: ${catDefault} yrs)</label>
            <input type="number" class="form-control" id="lcu-life" min="10" max="150" value="${b.expectedServiceLifeYears || catDefault}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Estimated End-of-Service-Life Date (Auto)</label>
            <input type="date" class="form-control" id="lcu-eol" value="${b.estimatedEndOfLifeDate || calculateEndOfLifeDate(b.constructionDate, b.yearOfConstruction, b.expectedServiceLifeYears)}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Next Structural Inspection Date</label>
            <input type="date" class="form-control" id="lcu-next-insp" value="${b.nextStructuralInspectionDate || ''}" />
          </div>
        </div>
        <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
          <button type="submit" class="btn btn-primary">Save Lifecycle Record</button>
        </div>
      </form>
    `,
    onMount: (close) => {
      document.getElementById('lcu-life')?.addEventListener('input', (e) => {
        document.getElementById('lcu-eol').value = calculateEndOfLifeDate(
          b.constructionDate,
          b.yearOfConstruction,
          e.target.value
        );
      });

      document.getElementById('lc-update-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        b.lifecycleStage = document.getElementById('lcu-stage').value;
        b.structuralCondition = document.getElementById('lcu-cond').value;
        b.expectedServiceLifeYears = Number(document.getElementById('lcu-life').value);
        b.estimatedEndOfLifeDate = document.getElementById('lcu-eol').value;
        b.nextStructuralInspectionDate = document.getElementById('lcu-next-insp').value;

        logActivity(db, user.name, `Updated lifecycle stage to ${b.lifecycleStage}`, b.id);
        saveDB(db);
        close();
        showToast(`Lifecycle updated for ${b.id}.`, 'success');
        if (typeof onSaved === 'function') onSaved();
      });
    }
  });
}
