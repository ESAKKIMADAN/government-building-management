import { DEFAULT_SERVICE_LIFE_BY_CATEGORY, getActiveDistrict, getTalukList } from './config.js';
import {
  BUILDING_CATEGORIES,
  calculateBuildingAge,
  computeScheduleStatus,
  formatDisplayDate,
  formatINR,
  getBuildingStatus,
  getDistrictBuildings,
  getDistrictComplaints,
  getDistrictDemolitions,
  getDistrictExpenditures,
  getDistrictReconstructions,
  getDistrictSchedules,
  getDistrictWorkOrders,
  logActivity,
  resetDB,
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

function exportCSV(filename, headers, rows) {
  const esc = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.map((h) => esc(h.label)).join(','),
    ...rows.map((r) => headers.map((h) => esc(r[h.key])).join(','))
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const REPORT_TYPES = [
  { id: 'building_inv', label: 'Building Inventory' },
  { id: 'taluk_details', label: 'Taluk-wise Details' },
  { id: 'lifecycle', label: 'Lifecycle & End-of-Life' },
  { id: 'schedules', label: 'Maintenance Schedules' },
  { id: 'overdue', label: 'Overdue Maintenance' },
  { id: 'complaints', label: 'Repair Complaints' },
  { id: 'renovation', label: 'Renovation Progress' },
  { id: 'demolition_recon', label: 'Demolition & Reconstruction' },
  { id: 'expenditure', label: 'Budget & Expenditure' }
];

export function renderReports(container, db, navigate, initialTab = 'building_inv', allowedTabs = null) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const visibleTabs = allowedTabs ? REPORT_TYPES.filter((t) => allowedTabs.includes(t.id)) : REPORT_TYPES;
  let activeTab = visibleTabs.some((t) => t.id === initialTab) ? initialTab : visibleTabs[0]?.id || 'building_inv';
  let talukFilter = 'All';

  const reminderDays = db.settings?.reminderDays ?? 30;

  const buildReportData = () => {
    const allDistBuildings = getDistrictBuildings(db);
    const bList = allDistBuildings.filter((b) => talukFilter === 'All' || b.taluk === talukFilter);
    const bIds = new Set(bList.map((b) => b.id));
    const schedules = getDistrictSchedules(db);
    const complaints = getDistrictComplaints(db);
    const expenditures = getDistrictExpenditures(db);
    const workOrders = getDistrictWorkOrders(db);
    const demolitions = getDistrictDemolitions(db);
    const reconstructions = getDistrictReconstructions(db);

    switch (activeTab) {
      case 'building_inv': {
        const rows = bList.map((b) => ({
          id: b.id,
          name: b.name,
          category: b.category,
          taluk: b.taluk,
          village: b.village || '—',
          department: b.department,
          areaSqFt: b.areaSqFt,
          engineer: b.assignedEngineer,
          status: getBuildingStatus(b.id, db)
        }));
        return {
          title: `${dist.name} District — Government Building Inventory`,
          headers: [
            { key: 'id', label: 'Building ID' },
            { key: 'name', label: 'Building Name' },
            { key: 'category', label: 'Category' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'village', label: 'Town / Village' },
            { key: 'department', label: 'Department' },
            { key: 'areaSqFt', label: 'Area (sq.ft)' },
            { key: 'engineer', label: 'Assigned Engineer' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'taluk_details': {
        const map = {};
        bList.forEach((b) => {
          if (!map[b.taluk]) {
            map[b.taluk] = {
              taluk: b.taluk,
              count: 0,
              area: 0,
              categories: new Set(),
              subdivision: b.subdivision || b.maintenanceAuthority
            };
          }
          map[b.taluk].count += 1;
          map[b.taluk].area += Number(b.areaSqFt) || 0;
          map[b.taluk].categories.add(b.category);
        });
        return {
          title: `${dist.name} District — Taluk-wise Building Details`,
          headers: [
            { key: 'taluk', label: 'Taluk' },
            { key: 'count', label: 'Registered Buildings' },
            { key: 'area', label: 'Total Area (sq.ft)' },
            { key: 'categoryList', label: 'Categories' },
            { key: 'subdivision', label: 'Responsible Sub-Division' }
          ],
          rows: Object.values(map).map((r) => ({
            ...r,
            categoryList: Array.from(r.categories).join(', ')
          }))
        };
      }
      case 'lifecycle': {
        const rows = bList.map((b) => ({
          id: b.id,
          name: b.name,
          taluk: b.taluk,
          age: `${calculateBuildingAge(b)} yrs`,
          serviceLife: `${b.expectedServiceLifeYears} yrs`,
          eolDate: b.estimatedEndOfLifeDate,
          condition: b.structuralCondition,
          status: b.lifecycleStage
        }));
        return {
          title: `${dist.name} District — Building Lifecycle & End-of-Service-Life Report`,
          headers: [
            { key: 'id', label: 'Building ID' },
            { key: 'name', label: 'Building Name' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'age', label: 'Age' },
            { key: 'serviceLife', label: 'Expected Life' },
            { key: 'eolDate', label: 'Est. End-of-Life' },
            { key: 'condition', label: 'Structural Condition' },
            { key: 'status', label: 'Lifecycle Stage' }
          ],
          rows
        };
      }
      case 'schedules': {
        const rows = schedules
          .filter((s) => bIds.has(s.buildingId))
          .map((s) => {
            const b = bList.find((x) => x.id === s.buildingId);
            return {
              id: s.id,
              building: b?.name || s.buildingId,
              taluk: b?.taluk || '',
              category: s.category,
              lastCompletedDate: s.lastCompletedDate,
              nextDueDate: s.nextDueDate,
              estimatedCost: s.estimatedCost,
              status: computeScheduleStatus(s, reminderDays)
            };
          });
        return {
          title: `${dist.name} District — Periodic Maintenance Schedules`,
          headers: [
            { key: 'id', label: 'Schedule ID' },
            { key: 'building', label: 'Building' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'category', label: 'Maintenance Type' },
            { key: 'lastCompletedDate', label: 'Last Completed' },
            { key: 'nextDueDate', label: 'Next Due Date' },
            { key: 'estimatedCost', label: 'Est. Cost (INR)' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'overdue': {
        const rows = schedules
          .filter((s) => bIds.has(s.buildingId))
          .map((s) => {
            const b = bList.find((x) => x.id === s.buildingId);
            return {
              id: s.id,
              building: b?.name || s.buildingId,
              taluk: b?.taluk || '',
              category: s.category,
              nextDueDate: s.nextDueDate,
              engineer: s.assignedEngineer,
              estimatedCost: s.estimatedCost,
              status: computeScheduleStatus(s, reminderDays)
            };
          })
          .filter((r) => r.status === 'Overdue');
        return {
          title: `${dist.name} District — Overdue Maintenance Report`,
          headers: [
            { key: 'id', label: 'Schedule ID' },
            { key: 'building', label: 'Building' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'category', label: 'Category' },
            { key: 'nextDueDate', label: 'Due Date' },
            { key: 'engineer', label: 'Assigned Engineer' },
            { key: 'estimatedCost', label: 'Est. Cost (INR)' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'complaints': {
        const rows = complaints
          .filter((c) => bIds.has(c.buildingId))
          .map((c) => {
            const b = bList.find((x) => x.id === c.buildingId);
            return {
              id: c.id,
              building: b?.name || c.buildingId,
              taluk: b?.taluk || '',
              category: c.category,
              date: c.date,
              submittedBy: c.submittedBy,
              estimatedCost: c.estimatedCost,
              status: c.status
            };
          });
        return {
          title: `${dist.name} District — Repair Complaints Report`,
          headers: [
            { key: 'id', label: 'Complaint ID' },
            { key: 'building', label: 'Building' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'category', label: 'Category' },
            { key: 'date', label: 'Date' },
            { key: 'submittedBy', label: 'Submitted By' },
            { key: 'estimatedCost', label: 'Est. Cost (INR)' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'renovation': {
        const rows = workOrders
          .filter((w) => bIds.has(w.buildingId))
          .map((w) => {
            const b = bList.find((x) => x.id === w.buildingId);
            return {
              id: w.id,
              building: b?.name || w.buildingId,
              taluk: b?.taluk || '',
              category: w.category,
              contractorName: w.contractorName,
              approvedBudget: w.approvedBudget,
              progress: `${w.progress}%`,
              targetDate: w.targetDate,
              status: w.status
            };
          });
        return {
          title: `${dist.name} District — Renovation & Work Order Progress`,
          headers: [
            { key: 'id', label: 'Work Order' },
            { key: 'building', label: 'Building' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'category', label: 'Work Type' },
            { key: 'contractorName', label: 'Contractor' },
            { key: 'approvedBudget', label: 'Budget (INR)' },
            { key: 'progress', label: 'Progress' },
            { key: 'targetDate', label: 'Target Date' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'demolition_recon': {
        const rows = [
          ...demolitions
            .filter((d) => bIds.has(d.buildingId))
            .map((d) => ({
              refId: d.id,
              type: 'Demolition',
              buildingId: d.buildingId,
              cost: d.actualCost || d.estimatedCost,
              authorityOrContractor: d.approvalAuthority,
              status: d.approvalStatus
            })),
          ...reconstructions
            .filter((r) => bIds.has(r.originalBuildingId))
            .map((r) => ({
              refId: r.id,
              type: `Reconstruction (${r.progress}%)`,
              buildingId: r.originalBuildingId,
              cost: r.approvedBudget,
              authorityOrContractor: r.contractorName,
              status: r.tenderStatus
            }))
        ];
        return {
          title: `${dist.name} District — Demolition & Reconstruction Summary`,
          headers: [
            { key: 'refId', label: 'Record ID' },
            { key: 'type', label: 'Activity Type' },
            { key: 'buildingId', label: 'Building ID' },
            { key: 'cost', label: 'Estimated / Approved Cost (INR)' },
            { key: 'authorityOrContractor', label: 'Authority / Contractor' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      case 'expenditure': {
        const rows = expenditures
          .filter((e) => bIds.has(e.buildingId))
          .map((e) => {
            const b = bList.find((x) => x.id === e.buildingId);
            return {
              workOrderId: e.workOrderId,
              taluk: b?.taluk || e.taluk || '',
              department: e.department,
              financialYear: e.financialYear,
              approvedBudget: e.approvedBudget,
              actualExpenditure: e.actualExpenditure,
              status: e.paymentStatus
            };
          });
        return {
          title: `${dist.name} District — Budget & Expenditure Report`,
          headers: [
            { key: 'workOrderId', label: 'Work Order' },
            { key: 'taluk', label: 'Taluk' },
            { key: 'department', label: 'Department' },
            { key: 'financialYear', label: 'FY' },
            { key: 'approvedBudget', label: 'Approved (INR)' },
            { key: 'actualExpenditure', label: 'Actual (INR)' },
            { key: 'status', label: 'Status' }
          ],
          rows
        };
      }
      default:
        return { title: '', headers: [], rows: [] };
    }
  };

  const draw = () => {
    const report = buildReportData();

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Reports & Analytics' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Reports &amp; Analytics</h1>
          <p class="page-subtitle">Exclusively scoped to ${escapeHTML(dist.name)} District, ${escapeHTML(dist.state)}, ${escapeHTML(dist.country)}</p>
        </div>
        <div class="header-actions no-print">
          <button type="button" class="btn btn-secondary" id="btn-print-report">
            <i data-lucide="printer" style="width:16px;height:16px;"></i> Print Report
          </button>
          <button type="button" class="btn btn-primary" id="btn-export-csv">
            <i data-lucide="download" style="width:16px;height:16px;"></i> Export CSV
          </button>
        </div>
      </div>

      <div class="tabs-bar no-print">
        ${visibleTabs
          .map(
            (t) => `<button type="button" class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">${escapeHTML(t.label)}</button>`
          )
          .join('')}
      </div>

      <div class="filter-bar no-print">
        <select class="form-control" id="rep-taluk-filter">
          <option value="All">All Taluks in ${escapeHTML(dist.name)}</option>
          ${taluks.map((t) => `<option value="${escapeHTML(t)}" ${talukFilter === t ? 'selected' : ''}>${escapeHTML(t)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHTML(report.title)}</h3>
            <span class="card-subtitle">${report.rows.length} records (${escapeHTML(dist.name)} Demonstration Data)</span>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>${report.headers.map((h) => `<th>${escapeHTML(h.label)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${
                report.rows.length === 0
                  ? `<tr><td colspan="${report.headers.length}" style="text-align:center;padding:24px;color:var(--text-muted);">No records found.</td></tr>`
                  : report.rows
                      .map(
                        (r) => `
                  <tr>
                    ${report.headers
                      .map((h) => {
                        const v = r[h.key];
                        if (h.key === 'status') return `<td>${renderBadge(v)}</td>`;
                        if (['estimatedCost', 'approvedBudget', 'actualExpenditure', 'cost'].includes(h.key)) {
                          return `<td>${formatINR(v)}</td>`;
                        }
                        if (['nextDueDate', 'lastCompletedDate', 'date', 'targetDate', 'eolDate'].includes(h.key)) {
                          return `<td style="white-space:nowrap;">${formatDisplayDate(v)}</td>`;
                        }
                        return `<td>${escapeHTML(v)}</td>`;
                      })
                      .join('')}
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

    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        draw();
      });
    });

    document.getElementById('rep-taluk-filter')?.addEventListener('change', (e) => {
      talukFilter = e.target.value;
      draw();
    });

    document.getElementById('btn-print-report')?.addEventListener('click', () => window.print());
    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      exportCSV(`tn_smartgov_${dist.key}_${activeTab}`, report.headers, report.rows);
      showToast(`Exported ${report.title} to CSV.`, 'success');
    });
  };

  draw();
}

export function renderUsersPage(container, db, user, navigate) {
  const dist = getActiveDistrict();

  const draw = () => {
    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'User Management' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — User Management</h1>
          <p class="page-subtitle">Manage authorized engineers, institution heads &amp; contractors for ${escapeHTML(dist.name)} District</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-user">
          <i data-lucide="user-plus" style="width:16px;height:16px;"></i> Add Portal User
        </button>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name &amp; Designation</th>
                <th>Username / Email</th>
                <th>Role</th>
                <th>Sub-Division</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${db.users
                .map(
                  (u) => `
                <tr>
                  <td>
                    <strong>${escapeHTML(u.name)}</strong>
                    <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(u.designation)}</div>
                  </td>
                  <td style="font-size:12.5px;">
                    <div><code>${escapeHTML(u.username)}</code></div>
                    <div style="color:var(--text-muted);">${escapeHTML(u.email)}</div>
                  </td>
                  <td>${escapeHTML(u.role)}</td>
                  <td style="font-size:12.5px;">${escapeHTML(u.subdivision || dist.name)}</td>
                  <td>${renderBadge(u.active === false ? 'Rejected' : 'Active')}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm toggle-usr-btn" data-id="${escapeHTML(u.id)}" ${u.id === user.id ? 'disabled' : ''}>
                      ${u.active === false ? 'Activate' : 'Deactivate'}
                    </button>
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

    container.querySelectorAll('.toggle-usr-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = db.users.find((u) => u.id === btn.getAttribute('data-id'));
        if (!target) return;
        target.active = target.active === false;
        logActivity(db, user.name, `${target.active ? 'Activated' : 'Deactivated'} user ${target.username}`, target.id);
        saveDB(db);
        showToast(`User ${target.username} updated.`, 'success');
        draw();
      });
    });

    document.getElementById('btn-add-user')?.addEventListener('click', () => {
      openModal({
        title: `Register ${dist.name} District Portal User`,
        bodyHTML: `
          <form id="usr-add-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Full Name <span class="req">*</span></label>
                <input type="text" class="form-control" id="ua-name" required />
              </div>
              <div class="form-group">
                <label class="form-label">Username <span class="req">*</span></label>
                <input type="text" class="form-control" id="ua-uname" required />
              </div>
              <div class="form-group">
                <label class="form-label">Email <span class="req">*</span></label>
                <input type="email" class="form-control" id="ua-email" required />
              </div>
              <div class="form-group">
                <label class="form-label">Role <span class="req">*</span></label>
                <select class="form-control" id="ua-role">
                  <option value="Assistant Engineer">Assistant Engineer</option>
                  <option value="Executive Engineer">Executive Engineer</option>
                  <option value="Department / Institution Head">Department / Institution Head</option>
                  <option value="Contractor">Contractor</option>
                  <option value="System Administrator">System Administrator</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Sub-Division</label>
                <select class="form-control" id="ua-subdiv">
                  ${dist.subdivisions.map((s) => `<option value="${escapeHTML(s.name)}">${escapeHTML(s.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Designation</label>
                <input type="text" class="form-control" id="ua-desig" value="PWD Field Engineer" />
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Add User</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('usr-add-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const newU = {
              id: `USR-${Date.now()}`,
              username: document.getElementById('ua-uname').value.trim(),
              email: document.getElementById('ua-email').value.trim(),
              password: 'Demo@123',
              name: document.getElementById('ua-name').value.trim(),
              role: document.getElementById('ua-role').value,
              designation: document.getElementById('ua-desig').value.trim(),
              division: dist.divisionHeader,
              subdivision: document.getElementById('ua-subdiv').value,
              active: true
            };
            db.users.unshift(newU);
            logActivity(db, user.name, `Created user ${newU.username} (${newU.role})`, newU.id);
            saveDB(db);
            close();
            showToast(`User ${newU.username} added (default password Demo@123).`, 'success');
            draw();
          });
        }
      });
    });
  };

  draw();
}

export function renderSettings(container, db, user, navigate, onDBReset) {
  const dist = getActiveDistrict();
  const lifeMap = db.settings?.serviceLifeByCategory || { ...DEFAULT_SERVICE_LIFE_BY_CATEGORY };

  container.innerHTML = `
    ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Settings & Thresholds' }])}

    <div class="page-header">
      <div>
        <h1 class="page-title">Settings &amp; Lifecycle Thresholds (${escapeHTML(dist.name)} District)</h1>
        <p class="page-subtitle">Configure maintenance reminder window, service-life warning thresholds &amp; category lifespans</p>
      </div>
    </div>

    <div class="grid-2-cols">
      <form class="card" id="settings-form">
        <div class="card-header">
          <h3 class="card-title">District Maintenance &amp; Service-Life Thresholds</h3>
        </div>
        <div class="card-body">
          <div class="form-grid">
            <div class="form-group full-width">
              <label class="form-label">Active District (Central Config: <code>src/js/config.js</code>)</label>
              <input type="text" class="form-control" value="${escapeHTML(dist.name)} (${escapeHTML(dist.code)}) — ${escapeHTML(dist.state)}, ${escapeHTML(dist.country)}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Maintenance Due Reminder Window (Days)</label>
              <input type="number" class="form-control" id="set-reminder-days" min="7" max="180" value="${db.settings?.reminderDays ?? 30}" required />
            </div>
            <div class="form-group">
              <label class="form-label">End-of-Life Warning Threshold (Years)</label>
              <input type="number" class="form-control" id="set-eol-warn" min="1" max="20" value="${db.settings?.eolWarningYears ?? 5}" required />
            </div>
            <div class="form-group">
              <label class="form-label">End-of-Life Critical Threshold (Years)</label>
              <input type="number" class="form-control" id="set-eol-crit" min="1" max="10" value="${db.settings?.eolCriticalYears ?? 2}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Division Header Title</label>
              <input type="text" class="form-control" id="set-dept-name" value="${escapeHTML(db.settings?.departmentName || '')}" required />
            </div>
          </div>

          <h4 style="margin:16px 0 8px;">Illustrative Service Life by Building Category (Years)</h4>
          <div class="form-grid">
            ${BUILDING_CATEGORIES.map(
              (cat) => `
              <div class="form-group">
                <label class="form-label">${escapeHTML(cat)}</label>
                <input type="number" class="form-control cat-life-input" data-cat="${escapeHTML(cat)}" min="15" max="120" value="${lifeMap[cat] ?? 50}" />
              </div>
            `
            ).join('')}
          </div>

          <button type="submit" class="btn btn-primary" style="margin-top:16px;">Save Configuration</button>
        </div>
      </form>

      <div class="card" style="align-self:start;">
        <div class="card-header">
          <h3 class="card-title">${escapeHTML(dist.name)} PWD Sub-Divisions &amp; Demo Reset</h3>
        </div>
        <div class="card-body">
          <p style="margin-top:0;font-size:12px;color:var(--text-secondary);">
            ${escapeHTML(dist.boundaryNotice || '')}
          </p>
          <div style="margin-bottom:14px;">
            ${dist.subdivisions
              .map(
                (s) => `
              <div style="padding:8px 10px;border:1px solid var(--border-light);border-radius:5px;margin-bottom:8px;font-size:12.5px;">
                <strong>${escapeHTML(s.name)}</strong><br/>
                <span style="color:var(--text-secondary);">Engineer: ${escapeHTML(s.engineerName)} &bull; Taluks: ${escapeHTML(s.taluks.join(', '))}</span>
              </div>
            `
              )
              .join('')}
          </div>
          <button type="button" class="btn btn-danger" id="btn-reset-demo">
            <i data-lucide="rotate-ccw" style="width:16px;height:16px;"></i> Reset ${escapeHTML(dist.name)} Demo Data
          </button>
        </div>
      </div>
    </div>
  `;

  refreshIcons();
  bindBreadcrumbEvents(container, navigate);

  document.getElementById('settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    db.settings.reminderDays = Number(document.getElementById('set-reminder-days').value) || 30;
    db.settings.eolWarningYears = Number(document.getElementById('set-eol-warn').value) || 5;
    db.settings.eolCriticalYears = Number(document.getElementById('set-eol-crit').value) || 2;
    db.settings.departmentName = document.getElementById('set-dept-name').value.trim();

    const updatedLife = {};
    container.querySelectorAll('.cat-life-input').forEach((inp) => {
      updatedLife[inp.getAttribute('data-cat')] = Number(inp.value) || 50;
    });
    db.settings.serviceLifeByCategory = updatedLife;

    logActivity(db, user.name, `Updated lifecycle & reminder configuration`, `${dist.name} Settings`);
    saveDB(db);
    showToast('Settings and lifecycle thresholds saved.', 'success');
  });

  document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
    if (window.confirm(`Reset all local demo data back to initial ${dist.name} District sample records?`)) {
      const fresh = resetDB();
      onDBReset(fresh);
      showToast(`${dist.name} demo data reset to initial state.`, 'success');
    }
  });
}
