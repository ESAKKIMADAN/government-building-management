import { openBuildingFormModal } from './buildings.js';
import { getActiveDistrict } from './config.js';
import {
  BUILDING_CATEGORIES,
  formatDisplayDate,
  getBuildingRenovationStatus,
  getTodayISO
} from './data.js';
import { escapeHTML, refreshIcons, renderBadge } from './ui.js';

export function renderDashboard(container, db, openDatabaseWithFilter, onDBChanged, onOpenAddPage, onViewBuilding) {
  const dist = getActiveDistrict();
  const today = getTodayISO();
  const reminderDays = db.settings?.reminderDays ?? 30;
  const buildings = db.buildings || [];

  let overdueCount = 0;
  let dueTodayCount = 0;
  let dueSoonCount = 0;
  let upcomingCount = 0;
  let demolitionCount = 0;

  const categoryStats = {};
  BUILDING_CATEGORIES.forEach((cat) => {
    categoryStats[cat] = {
      total: 0,
      overdue: 0,
      dueSoon: 0,
      upcoming: 0,
      demolition: 0
    };
  });

  buildings.forEach((b) => {
    const status = getBuildingRenovationStatus(b, today, reminderDays);
    if (!categoryStats[b.category]) {
      categoryStats[b.category] = { total: 0, overdue: 0, dueSoon: 0, upcoming: 0, demolition: 0 };
    }
    const cs = categoryStats[b.category];
    cs.total += 1;

    if (status === 'Overdue') {
      overdueCount += 1;
      cs.overdue += 1;
    } else if (status === 'Due Today') {
      dueTodayCount += 1;
      cs.dueSoon += 1;
    } else if (status === 'Due Soon') {
      dueSoonCount += 1;
      cs.dueSoon += 1;
    } else if (status === 'Demolished' || status === 'Demolition Scheduled') {
      demolitionCount += 1;
      cs.demolition += 1;
    } else {
      upcomingCount += 1;
      cs.upcoming += 1;
    }
  });

  const demolitionList = buildings
    .filter((b) => Boolean(b.demolitionDate))
    .sort((a, b) => a.demolitionDate.localeCompare(b.demolitionDate))
    .slice(0, 10);

  const recentRenovations = buildings
    .filter((b) => Boolean(b.lastRenovationDate))
    .sort((a, b) => b.lastRenovationDate.localeCompare(a.lastRenovationDate))
    .slice(0, 10);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Admin Dashboard — ${escapeHTML(dist.name)} Building Database</h1>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" id="dash-add-btn">
          <i data-lucide="plus" style="width:15px;height:15px;"></i> Add Building
        </button>
        <button type="button" class="btn btn-primary" id="dash-view-db-btn">
          <i data-lucide="database" style="width:15px;height:15px;"></i> Open Buildings Database
        </button>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="summary-grid">
      <div class="summary-card highlight-green" data-filter-status="ALL">
        <div>
          <div class="summary-label">Total Buildings</div>
          <div class="summary-value">${buildings.length}</div>
          <div class="summary-hint">${BUILDING_CATEGORIES.length} categories in database</div>
        </div>
      </div>

      <div class="summary-card" data-filter-status="Overdue">
        <div>
          <div class="summary-label">Overdue Renovations</div>
          <div class="summary-value">${overdueCount}</div>
          <div class="summary-hint">Renovation date passed</div>
        </div>
      </div>

      <div class="summary-card" data-filter-status="DUE_ALERT">
        <div>
          <div class="summary-label">Due Today &amp; Next 30 Days</div>
          <div class="summary-value">${dueTodayCount + dueSoonCount}</div>
          <div class="summary-hint">${dueTodayCount} today &bull; ${dueSoonCount} upcoming</div>
        </div>
      </div>

      <div class="summary-card" data-filter-status="Upcoming">
        <div>
          <div class="summary-label">Upcoming Cycles</div>
          <div class="summary-value">${upcomingCount}</div>
          <div class="summary-hint">Scheduled beyond 30 days</div>
        </div>
      </div>

      <div class="summary-card" data-filter-status="DEMOLITION_ALL">
        <div>
          <div class="summary-label">Demolition Records</div>
          <div class="summary-value">${demolitionCount}</div>
          <div class="summary-hint">Scheduled or demolished</div>
        </div>
      </div>
    </div>

    <!-- Category Breakdown Table -->
    <div class="card" style="margin-bottom:18px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Buildings by Category</h2>
        </div>
      </div>
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Share</th>
              <th>Total Buildings</th>
              <th>Overdue</th>
              <th>Due Today / 30 Days</th>
              <th>Upcoming</th>
              <th>Demolition</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              const maxCatTotal = Math.max(1, ...BUILDING_CATEGORIES.map((c) => categoryStats[c]?.total || 0));
              return BUILDING_CATEGORIES.map((cat) => {
                const s = categoryStats[cat];
                const barPct = Math.max(10, Math.round((s.total / maxCatTotal) * 100));
                return `
                  <tr class="clickable-row" data-cat="${escapeHTML(cat)}">
                    <td><strong>${escapeHTML(cat)}</strong></td>
                    <td>
                      <div class="cat-bar-track" title="${s.total} buildings">
                        <div class="cat-bar-fill" style="width:${barPct}%;"></div>
                      </div>
                    </td>
                    <td><strong>${s.total}</strong></td>
                    <td>${s.overdue}</td>
                    <td>${s.dueSoon}</td>
                    <td>${s.upcoming}</td>
                    <td>${s.demolition}</td>
                  </tr>
                `;
              }).join('');
            })()}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Demolition & Recent Renovations Overview -->
    <div class="grid-2-cols">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Demolition Dates (${demolitionCount})</h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-dem-all-btn">View All</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Category</th>
                <th>Demolition Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${
                demolitionList.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;padding:18px;">No demolition records.</td></tr>'
                  : demolitionList
                      .map((b) => {
                        const st = getBuildingRenovationStatus(b, today, reminderDays);
                        return `
                          <tr class="clickable-row dash-edit-row" data-id="${escapeHTML(b.id)}">
                            <td><strong>${escapeHTML(b.id)}</strong><div class="cell-sub">${escapeHTML(b.name)}</div></td>
                            <td>${escapeHTML(b.category)}</td>
                            <td><strong>${formatDisplayDate(b.demolitionDate)}</strong></td>
                            <td>${renderBadge(st)}</td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Recent Last Renovations</h2>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="dash-recent-ren-btn">Sort by Last</button>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Last Renovation</th>
                <th>Next Renovation</th>
                <th>What Next</th>
              </tr>
            </thead>
            <tbody>
              ${
                recentRenovations.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;padding:18px;">No prior renovations recorded.</td></tr>'
                  : recentRenovations
                      .map(
                        (b) => `
                          <tr class="clickable-row dash-edit-row" data-id="${escapeHTML(b.id)}">
                            <td><strong>${escapeHTML(b.id)}</strong><div class="cell-sub">${escapeHTML(b.name)}</div></td>
                            <td><strong>${formatDisplayDate(b.lastRenovationDate)}</strong></td>
                            <td>${formatDisplayDate(b.nextRenovationDate)}</td>
                            <td class="cell-sub">${escapeHTML(b.nextRenovationItem)}</td>
                          </tr>
                        `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  refreshIcons();

  document.getElementById('dash-view-db-btn')?.addEventListener('click', () => openDatabaseWithFilter({}));
  document.getElementById('dash-dem-all-btn')?.addEventListener('click', () => openDatabaseWithFilter({ status: 'DEMOLITION_ALL' }));
  document.getElementById('dash-recent-ren-btn')?.addEventListener('click', () => openDatabaseWithFilter({ sortBy: 'last-ren-desc' }));

  document.getElementById('dash-add-btn')?.addEventListener('click', () => {
    if (typeof onOpenAddPage === 'function') {
      onOpenAddPage();
      return;
    }
    openBuildingFormModal(db, null, () => {
      if (typeof onDBChanged === 'function') onDBChanged();
    });
  });

  container.querySelectorAll('.summary-card[data-filter-status]').forEach((card) => {
    card.addEventListener('click', () => {
      const status = card.getAttribute('data-filter-status');
      openDatabaseWithFilter(status === 'ALL' ? {} : { status });
    });
  });

  container.querySelectorAll('tr.clickable-row[data-cat]').forEach((row) => {
    row.addEventListener('click', () => {
      const cat = row.getAttribute('data-cat');
      openDatabaseWithFilter({ category: cat });
    });
  });

  container.querySelectorAll('.dash-edit-row').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-id');
      if (id && typeof onViewBuilding === 'function') {
        onViewBuilding(id);
        return;
      }
      const b = db.buildings.find((x) => x.id === id);
      if (!b) return;
      openBuildingFormModal(db, b, () => {
        if (typeof onDBChanged === 'function') onDBChanged();
      });
    });
  });
}
