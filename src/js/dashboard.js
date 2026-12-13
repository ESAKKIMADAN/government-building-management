import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
} from 'chart.js';
import { getActiveDistrict } from './config.js';
import {
  computeScheduleStatus,
  formatDisplayDate,
  formatINR,
  getDaysBetween,
  getDistrictBuildings,
  getDistrictComplaints,
  getDistrictDemolitions,
  getDistrictExpenditures,
  getDistrictInspections,
  getDistrictReconstructions,
  getDistrictSchedules,
  getDistrictWorkOrders,
  getEndOfLifeWarningLevel,
  getStructuralInspectionStatus,
  getTodayISO
} from './data.js';
import { escapeHTML, renderBadge } from './ui.js';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  DoughnutController,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

const activeCharts = [];

function destroyActiveCharts() {
  while (activeCharts.length) {
    activeCharts.pop().destroy();
  }
}

export function buildNotifications(db) {
  const reminderDays = db.settings?.reminderDays ?? 30;
  const today = getTodayISO();
  const list = [];

  const buildings = getDistrictBuildings(db);
  const schedules = getDistrictSchedules(db);
  const complaints = getDistrictComplaints(db);
  const demolitions = getDistrictDemolitions(db);

  schedules.forEach((s) => {
    const b = buildings.find((x) => x.id === s.buildingId);
    const status = computeScheduleStatus(s, reminderDays);
    if (status === 'Overdue' || status === 'Due Soon') {
      const delta = getDaysBetween(today, s.nextDueDate);
      list.push({
        type: status === 'Overdue' ? 'danger' : 'warning',
        category: 'Maintenance Deadline',
        title: `${status}: ${s.category}`,
        message: `${b?.name || s.buildingId} (${delta < 0 ? `${Math.abs(delta)} days overdue` : `due in ${delta} days`})`,
        date: s.nextDueDate,
        route: status === 'Overdue' ? 'overdue' : 'upcoming'
      });
    }
  });

  buildings.forEach((b) => {
    const inspStatus = getStructuralInspectionStatus(b, reminderDays);
    if (inspStatus === 'Overdue' || inspStatus === 'Due Soon') {
      list.push({
        type: inspStatus === 'Overdue' ? 'danger' : 'warning',
        category: 'Structural Inspection',
        title: `Structural Inspection ${inspStatus}`,
        message: `${b.name} (${b.taluk} Taluk)`,
        date: b.nextStructuralInspectionDate,
        route: 'inspections'
      });
    }
    const eol = getEndOfLifeWarningLevel(b, db.settings);
    if (eol.isApproaching) {
      list.push({
        type: eol.level === 'Critical' ? 'danger' : 'warning',
        category: 'Service-Life Planning Indicator',
        title: `${eol.badge}: ${b.id}`,
        message: `${b.name} (${eol.remainingYears} yrs remaining to illustrative service life)`,
        date: b.estimatedEndOfLifeDate,
        route: 'lifecycle'
      });
    }
  });

  demolitions.forEach((d) => {
    if (d.approvalStatus === 'Approval Pending') {
      list.push({
        type: 'danger',
        category: 'Demolition Approval',
        title: `${d.id} Awaiting Approval`,
        message: `Building ${d.buildingId} recommended for demolition`,
        date: today,
        route: 'demolition'
      });
    }
  });

  complaints.forEach((c) => {
    if (['Submitted', 'Under Review'].includes(c.status)) {
      const b = buildings.find((x) => x.id === c.buildingId);
      list.push({
        type: 'info',
        category: 'Repair Approval',
        title: `${c.id} (${c.status})`,
        message: `${c.category} — ${b?.name || c.buildingId}`,
        date: c.date,
        route: 'approvals'
      });
    }
  });

  const order = { danger: 0, warning: 1, info: 2 };
  return list.sort((a, b) => order[a.type] - order[b.type]);
}

export function renderDashboard(container, db, navigate, onViewBuilding) {
  destroyActiveCharts();
  const dist = getActiveDistrict();
  const reminderDays = db.settings?.reminderDays ?? 30;

  const buildings = getDistrictBuildings(db);
  const schedules = getDistrictSchedules(db);
  const inspections = getDistrictInspections(db);
  const complaints = getDistrictComplaints(db);
  const workOrders = getDistrictWorkOrders(db);
  const expenditures = getDistrictExpenditures(db);
  const demolitions = getDistrictDemolitions(db);
  const reconstructions = getDistrictReconstructions(db);

  let dueSoonCount = 0;
  let overdueCount = 0;
  let completedSchedCount = 0;
  const upcomingItems = [];

  schedules.forEach((s) => {
    const st = computeScheduleStatus(s, reminderDays);
    if (st === 'Due Soon') {
      dueSoonCount += 1;
      upcomingItems.push({ ...s, status: st });
    } else if (st === 'Overdue') {
      overdueCount += 1;
    } else if (st === 'Completed') {
      completedSchedCount += 1;
    } else {
      upcomingItems.push({ ...s, status: st });
    }
  });

  const structInspDueList = buildings.filter((b) =>
    ['Due Soon', 'Overdue'].includes(getStructuralInspectionStatus(b, reminderDays))
  );
  const approachingEolList = buildings.filter((b) => getEndOfLifeWarningLevel(b, db.settings).isApproaching);
  const demPendingCount = demolitions.filter((d) => d.approvalStatus === 'Approval Pending').length;
  const ongoingReconCount = reconstructions.filter((r) => r.tenderStatus !== 'Completed').length;
  const completedMaintCount =
    completedSchedCount +
    workOrders.filter((w) => ['Completed', 'Verified'].includes(w.status)).length +
    (db.maintenanceHistory || []).filter((m) => buildings.some((b) => b.id === m.buildingId)).length;

  const pendingApprovals = complaints.filter((c) => ['Submitted', 'Under Review'].includes(c.status));
  const ongoingRenovations = workOrders.filter((w) => ['Assigned', 'Work in Progress'].includes(w.status));

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHTML(dist.name)} District – Government Building Maintenance Dashboard</h1>
        <p class="page-subtitle">
          Enterprise lifecycle, structural inspection, maintenance &amp; reconstruction oversight for ${escapeHTML(dist.name)} District, ${escapeHTML(dist.state)}, ${escapeHTML(dist.country)}
        </p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" data-nav="building-register">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Register Building
        </button>
        <button type="button" class="btn btn-secondary" data-nav="lifecycle">
          <i data-lucide="layers" style="width:16px;height:16px;"></i> Lifecycle Overview
        </button>
      </div>
    </div>

    <!-- 8 Summary Cards -->
    <div class="summary-grid">
      <div class="summary-card" data-nav="buildings">
        <div>
          <div class="summary-label">Total Registered Buildings</div>
          <div class="summary-value">${buildings.length}</div>
          <div class="summary-hint">In ${escapeHTML(dist.name)} District</div>
        </div>
        <div class="summary-icon"><i data-lucide="building-2" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-gold" data-nav="upcoming">
        <div>
          <div class="summary-label">Maintenance Due</div>
          <div class="summary-value">${dueSoonCount}</div>
          <div class="summary-hint">Within ${reminderDays}-day window</div>
        </div>
        <div class="summary-icon"><i data-lucide="calendar-clock" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-red" data-nav="overdue">
        <div>
          <div class="summary-label">Overdue Maintenance</div>
          <div class="summary-value">${overdueCount}</div>
          <div class="summary-hint">Requires immediate action</div>
        </div>
        <div class="summary-icon"><i data-lucide="alert-triangle" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-red" data-nav="inspections">
        <div>
          <div class="summary-label">Structural Inspections Due</div>
          <div class="summary-value">${structInspDueList.length}</div>
          <div class="summary-hint">Due soon or overdue</div>
        </div>
        <div class="summary-icon"><i data-lucide="clipboard-check" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-gold" data-nav="lifecycle">
        <div>
          <div class="summary-label">Approaching End of Service Life</div>
          <div class="summary-value">${approachingEolList.length}</div>
          <div class="summary-hint">Within ${db.settings?.eolWarningYears ?? 5} yrs (planning indicator)</div>
        </div>
        <div class="summary-icon"><i data-lucide="hourglass" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-red" data-nav="demolition">
        <div>
          <div class="summary-label">Demolition Approval Pending</div>
          <div class="summary-value">${demPendingCount}</div>
          <div class="summary-hint">Awaiting authorized sanction</div>
        </div>
        <div class="summary-icon"><i data-lucide="hammer" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-blue" data-nav="reconstruction">
        <div>
          <div class="summary-label">Ongoing Reconstruction Projects</div>
          <div class="summary-value">${ongoingReconCount}</div>
          <div class="summary-hint">Active linked rebuilds</div>
        </div>
        <div class="summary-icon"><i data-lucide="hard-hat" style="width:19px;height:19px;"></i></div>
      </div>

      <div class="summary-card accent-green" data-nav="maintenance">
        <div>
          <div class="summary-label">Completed Maintenance Works</div>
          <div class="summary-value">${completedMaintCount}</div>
          <div class="summary-hint">Verified &amp; historical works</div>
        </div>
        <div class="summary-icon"><i data-lucide="check-circle-2" style="width:19px;height:19px;"></i></div>
      </div>
    </div>

    <!-- Charts Row 1: Taluk, Department, Category -->
    <div class="charts-grid-3">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">1. Buildings by Taluk</h3>
            <span class="card-subtitle">${escapeHTML(dist.name)} Taluk distribution</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-taluk"></canvas></div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">2. Buildings by Department</h3>
            <span class="card-subtitle">Owning government departments</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-department"></canvas></div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">3. Buildings by Category</h3>
            <span class="card-subtitle">Schools, Hospitals, Offices, etc.</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-category"></canvas></div></div>
      </div>
    </div>

    <!-- Charts Row 2: Lifecycle Distribution & Structural Condition -->
    <div class="charts-grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">4. Building Lifecycle Distribution</h3>
            <span class="card-subtitle">Current lifecycle stage across ${escapeHTML(dist.name)} assets</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-lifecycle"></canvas></div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">5. Structural Condition Distribution</h3>
            <span class="card-subtitle">Engineering assessment classification</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-condition"></canvas></div></div>
      </div>
    </div>

    <!-- Charts Row 3: Annual Expenditure & Reconstruction Progress -->
    <div class="charts-grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">6. Annual Maintenance &amp; Capital Expenditure (₹ Lakhs)</h3>
            <span class="card-subtitle">Approved budget vs actual expenditure by month</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-expenditure"></canvas></div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">7. Reconstruction Project Progress (%)</h3>
            <span class="card-subtitle">Physical completion of linked reconstruction works</span>
          </div>
        </div>
        <div class="card-body"><div class="chart-box"><canvas id="chart-reconstruction"></canvas></div></div>
      </div>
    </div>

    <!-- Operational Lists Row 1: Upcoming Maintenance & Structural Assessment Alerts -->
    <div class="grid-2-cols">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Upcoming Maintenance</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="upcoming">View All</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Building</th><th>Work Type</th><th>Due Date</th><th>Status</th></tr></thead>
            <tbody>
              ${
                upcomingItems.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No upcoming schedules.</td></tr>'
                  : upcomingItems
                      .sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))
                      .slice(0, 5)
                      .map((s) => {
                        const b = buildings.find((x) => x.id === s.buildingId);
                        return `
                          <tr>
                            <td><strong>${escapeHTML(b?.name || s.buildingId)}</strong></td>
                            <td>${escapeHTML(s.category)}</td>
                            <td style="white-space:nowrap;">${formatDisplayDate(s.nextDueDate)}</td>
                            <td>${renderBadge(s.status)}</td>
                          </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Structural Assessment &amp; End-of-Life Alerts</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="lifecycle">Lifecycle View</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Building</th><th>Condition</th><th>Alert / Indicator</th></tr></thead>
            <tbody>
              ${
                approachingEolList.length === 0 && structInspDueList.length === 0
                  ? '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">No structural alerts.</td></tr>'
                  : [...new Map([...approachingEolList, ...structInspDueList].map((b) => [b.id, b])).values()]
                      .slice(0, 5)
                      .map((b) => {
                        const eol = getEndOfLifeWarningLevel(b, db.settings);
                        const insp = getStructuralInspectionStatus(b, reminderDays);
                        return `
                          <tr>
                            <td>
                              <a href="#p" class="dash-bldg-link" data-id="${escapeHTML(b.id)}"><strong>${escapeHTML(b.name)}</strong></a>
                              <div style="font-size:11px;color:var(--text-muted);">${escapeHTML(b.taluk)} Taluk</div>
                            </td>
                            <td>${renderBadge(b.structuralCondition)}</td>
                            <td>
                              ${eol.isApproaching ? renderBadge(eol.badge) : ''}
                              ${['Due Soon', 'Overdue'].includes(insp) ? renderBadge(insp) : ''}
                            </td>
                          </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Operational Lists Row 2: Recent Inspections & Pending Approvals -->
    <div class="grid-2-cols">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Recent Structural Inspections</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="inspections">All Inspections</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>ID</th><th>Building</th><th>Condition</th><th>Recommendation</th></tr></thead>
            <tbody>
              ${inspections
                .slice(0, 4)
                .map((i) => {
                  const b = buildings.find((x) => x.id === i.buildingId);
                  return `
                    <tr>
                      <td><strong>${escapeHTML(i.id)}</strong><div style="font-size:11px;color:var(--text-muted);">${formatDisplayDate(i.inspectionDate)}</div></td>
                      <td>${escapeHTML(b?.name || i.buildingId)}</td>
                      <td>${renderBadge(i.structuralCondition)}</td>
                      <td style="font-size:12px;">${escapeHTML(i.recommendedAction)}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Pending Approvals</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="approvals">Open Approvals</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Ref</th><th>Building / Item</th><th>Estimate</th><th>Status</th></tr></thead>
            <tbody>
              ${
                pendingApprovals.length === 0 && demPendingCount === 0
                  ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No pending approvals.</td></tr>'
                  : [
                      ...demolitions
                        .filter((d) => d.approvalStatus === 'Approval Pending')
                        .map((d) => ({
                          id: d.id,
                          label: `Demolition: ${d.buildingId}`,
                          cost: d.estimatedCost,
                          status: d.approvalStatus
                        })),
                      ...pendingApprovals.map((c) => ({
                        id: c.id,
                        label: `${c.category} (${c.buildingId})`,
                        cost: c.estimatedCost,
                        status: c.status
                      }))
                    ]
                      .slice(0, 5)
                      .map(
                        (item) => `
                  <tr>
                    <td><strong>${escapeHTML(item.id)}</strong></td>
                    <td>${escapeHTML(item.label)}</td>
                    <td>${formatINR(item.cost)}</td>
                    <td>${renderBadge(item.status)}</td>
                  </tr>`
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Operational Lists Row 3: Ongoing Renovation & Recent Demolition/Reconstruction Activities -->
    <div class="grid-2-cols">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Ongoing Renovation Projects</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="work-progress">Work Progress</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Work Order</th><th>Building</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>
              ${
                ongoingRenovations.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">No ongoing renovations.</td></tr>'
                  : ongoingRenovations
                      .map((w) => {
                        const b = buildings.find((x) => x.id === w.buildingId);
                        return `
                          <tr>
                            <td><strong>${escapeHTML(w.id)}</strong></td>
                            <td>${escapeHTML(b?.name || w.buildingId)}</td>
                            <td><strong>${w.progress}%</strong></td>
                            <td>${renderBadge(w.status)}</td>
                          </tr>`;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Recent Demolition &amp; Reconstruction Activities</h3>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="reconstruction">Projects</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Time</th><th>Actor</th><th>Activity</th><th>Target</th></tr></thead>
            <tbody>
              ${db.activities
                .slice(0, 5)
                .map(
                  (a) => `
                <tr>
                  <td style="white-space:nowrap;font-size:12px;color:var(--text-muted);">${escapeHTML(a.time)}</td>
                  <td><strong>${escapeHTML(a.actor)}</strong></td>
                  <td>${escapeHTML(a.action)}</td>
                  <td><code>${escapeHTML(a.target)}</code></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => navigate(el.getAttribute('data-nav')));
  });

  container.querySelectorAll('.dash-bldg-link').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (onViewBuilding) onViewBuilding(el.getAttribute('data-id'), 'overview');
    });
  });

  // Helper for counts
  const countBy = (arr, fn) => {
    const map = {};
    arr.forEach((item) => {
      const k = fn(item);
      map[k] = (map[k] || 0) + 1;
    });
    return map;
  };

  // 1. Buildings by Taluk
  const talukMap = countBy(buildings, (b) => b.taluk);
  activeCharts.push(
    new Chart(document.getElementById('chart-taluk'), {
      type: 'bar',
      data: {
        labels: Object.keys(talukMap),
        datasets: [{ label: 'Buildings', data: Object.values(talukMap), backgroundColor: '#17365D', borderRadius: 4 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    })
  );

  // 2. Buildings by Department
  const deptMap = countBy(buildings, (b) => (b.department || 'Other').replace(' Department', ''));
  activeCharts.push(
    new Chart(document.getElementById('chart-department'), {
      type: 'bar',
      data: {
        labels: Object.keys(deptMap),
        datasets: [{ label: 'Buildings', data: Object.values(deptMap), backgroundColor: '#245A85', borderRadius: 4 }]
      },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    })
  );

  // 3. Buildings by Category
  const catMap = countBy(buildings, (b) => b.category);
  activeCharts.push(
    new Chart(document.getElementById('chart-category'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(catMap),
        datasets: [{ data: Object.values(catMap), backgroundColor: ['#17365D', '#245A85', '#C6A45C', '#047857', '#6E7E91', '#B91C1C'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    })
  );

  // 4. Lifecycle Distribution
  const lcMap = countBy(buildings, (b) => b.lifecycleStage);
  activeCharts.push(
    new Chart(document.getElementById('chart-lifecycle'), {
      type: 'bar',
      data: {
        labels: Object.keys(lcMap),
        datasets: [{ label: 'Buildings', data: Object.values(lcMap), backgroundColor: '#C6A45C', borderRadius: 4 }]
      },
      options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }
    })
  );

  // 5. Structural Condition Distribution
  const condMap = countBy(buildings, (b) => b.structuralCondition);
  activeCharts.push(
    new Chart(document.getElementById('chart-condition'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(condMap),
        datasets: [{ data: Object.values(condMap), backgroundColor: ['#059669', '#245A85', '#D97706', '#EA580C', '#DC2626'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    })
  );

  // 6. Annual Maintenance Expenditure (in Lakhs)
  const monthAgg = {};
  expenditures.forEach((e) => {
    if (!monthAgg[e.month]) monthAgg[e.month] = { approved: 0, actual: 0 };
    monthAgg[e.month].approved += Number(((e.approvedBudget || 0) / 100000).toFixed(2));
    monthAgg[e.month].actual += Number(((e.actualExpenditure || 0) / 100000).toFixed(2));
  });
  activeCharts.push(
    new Chart(document.getElementById('chart-expenditure'), {
      type: 'line',
      data: {
        labels: Object.keys(monthAgg),
        datasets: [
          { label: 'Approved (₹ Lakhs)', data: Object.values(monthAgg).map((v) => v.approved), borderColor: '#17365D', tension: 0.25 },
          { label: 'Actual (₹ Lakhs)', data: Object.values(monthAgg).map((v) => v.actual), borderColor: '#059669', tension: 0.25 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
    })
  );

  // 7. Reconstruction Project Progress
  const reconLabels = reconstructions.length ? reconstructions.map((r) => `${r.id} (${r.taluk})`) : ['No Projects'];
  const reconData = reconstructions.length ? reconstructions.map((r) => r.progress) : [0];
  activeCharts.push(
    new Chart(document.getElementById('chart-reconstruction'), {
      type: 'bar',
      data: {
        labels: reconLabels,
        datasets: [{ label: 'Completion %', data: reconData, backgroundColor: '#047857', borderRadius: 4 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, max: 100 } } }
    })
  );
}
