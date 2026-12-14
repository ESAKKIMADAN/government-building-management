import { openBuildingFormModal, openMarkRenovatedModal } from './buildings.js';
import {
  BUILDING_CATEGORIES,
  buildAdminNotifications,
  formatDisplayDate
} from './data.js';
import { escapeHTML, refreshIcons, renderBadge } from './ui.js';

export function renderNotificationsPage(container, db, onDBChanged, onViewBuilding) {
  const state = {
    statusFilter: 'ALL',
    category: 'ALL',
    search: ''
  };

  const formatTimelineText = (deltaDays) => {
    if (deltaDays === null || deltaDays === undefined) return '—';
    if (deltaDays < 0) return `${Math.abs(deltaDays)} day(s) overdue`;
    if (deltaDays === 0) return 'Due today';
    return `Due in ${deltaDays} day(s)`;
  };

  const draw = () => {
    const allAlerts = buildAdminNotifications(db);
    const overdueCount = allAlerts.filter((a) => a.status === 'Overdue').length;
    const dueTodayCount = allAlerts.filter((a) => a.status === 'Due Today').length;
    const dueSoonCount = allAlerts.filter((a) => a.status === 'Due Soon').length;
    const demCount = allAlerts.filter((a) => a.status === 'Demolition Scheduled').length;

    const q = state.search.trim().toLowerCase();
    const filtered = allAlerts.filter((a) => {
      if (state.statusFilter !== 'ALL' && a.status !== state.statusFilter) return false;
      if (state.category !== 'ALL' && a.category !== state.category) return false;
      if (q) {
        const hay = `${a.buildingId} ${a.buildingName} ${a.category} ${a.taluk} ${a.nextRenovationItem}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Admin Renovation Notifications (${allAlerts.length})</h1>
        </div>
      </div>

      <div class="category-pills-bar">
        <button type="button" class="cat-pill ${state.statusFilter === 'ALL' ? 'active' : ''}" data-st="ALL">
          All Alerts (${allAlerts.length})
        </button>
        <button type="button" class="cat-pill ${state.statusFilter === 'Overdue' ? 'active' : ''}" data-st="Overdue">
          Overdue (${overdueCount})
        </button>
        <button type="button" class="cat-pill ${state.statusFilter === 'Due Today' ? 'active' : ''}" data-st="Due Today">
          Due Today (${dueTodayCount})
        </button>
        <button type="button" class="cat-pill ${state.statusFilter === 'Due Soon' ? 'active' : ''}" data-st="Due Soon">
          Due Soon (${dueSoonCount})
        </button>
        <button type="button" class="cat-pill ${state.statusFilter === 'Demolition Scheduled' ? 'active' : ''}" data-st="Demolition Scheduled">
          Demolition Scheduled (${demCount})
        </button>
      </div>

      <div class="filter-bar">
        <div class="filter-field search-field">
          <label class="filter-label" for="nf-search">Search Alerts</label>
          <input
            type="text"
            id="nf-search"
            class="form-control"
            placeholder="Building ID, name, taluk, or renovation work..."
            value="${escapeHTML(state.search)}"
          />
        </div>

        <div class="filter-field">
          <label class="filter-label" for="nf-cat">Category</label>
          <select id="nf-cat" class="form-control">
            <option value="ALL">All Categories</option>
            ${BUILDING_CATEGORIES.map(
              (c) => `<option value="${escapeHTML(c)}" ${state.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`
            ).join('')}
          </select>
        </div>

        <div class="filter-field" style="justify-content:flex-end;">
          <label class="filter-label">&nbsp;</label>
          <button type="button" class="btn btn-secondary" id="nf-reset">Reset</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Showing ${filtered.length} of ${allAlerts.length} Notifications</h2>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Category &amp; Taluk</th>
                <th>Target Date</th>
                <th>Timeline</th>
                <th>What to Renovate Next</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="7" style="text-align:center;padding:28px;">No matching notifications.</td></tr>'
                  : filtered
                      .map(
                        (a) => `
                    <tr>
                      <td>
                        <button type="button" class="building-link-btn" data-view-id="${escapeHTML(a.buildingId)}">
                          <strong>${escapeHTML(a.buildingId)}</strong>
                          <div>${escapeHTML(a.buildingName)}</div>
                        </button>
                      </td>
                      <td>
                        <div>${escapeHTML(a.category)}</div>
                        <div class="cell-sub">${escapeHTML(a.taluk)}</div>
                      </td>
                      <td><strong>${formatDisplayDate(a.targetDate)}</strong></td>
                      <td>${escapeHTML(formatTimelineText(a.deltaDays))}</td>
                      <td><strong>${escapeHTML(a.nextRenovationItem)}</strong></td>
                      <td>${renderBadge(a.status)}</td>
                      <td>
                        <div class="table-actions">
                          <button type="button" class="btn btn-secondary btn-sm nf-edit-btn" data-id="${escapeHTML(a.buildingId)}">Edit</button>
                          ${
                            a.status === 'Demolition Scheduled'
                              ? ''
                              : `<button type="button" class="btn btn-primary btn-sm nf-ren-btn" data-id="${escapeHTML(a.buildingId)}">Mark Renovated</button>`
                          }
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

    container.querySelectorAll('.cat-pill[data-st]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.statusFilter = btn.getAttribute('data-st') || 'ALL';
        draw();
      });
    });

    document.getElementById('nf-search')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      draw();
      const input = document.getElementById('nf-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    document.getElementById('nf-cat')?.addEventListener('change', (e) => {
      state.category = e.target.value;
      draw();
    });

    document.getElementById('nf-reset')?.addEventListener('click', () => {
      state.statusFilter = 'ALL';
      state.category = 'ALL';
      state.search = '';
      draw();
    });

    container.querySelectorAll('.building-link-btn[data-view-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-view-id');
        if (id && typeof onViewBuilding === 'function') {
          onViewBuilding(id);
        }
      });
    });

    container.querySelectorAll('.nf-edit-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = db.buildings.find((x) => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        openBuildingFormModal(db, b, () => {
          if (typeof onDBChanged === 'function') onDBChanged();
        });
      });
    });

    container.querySelectorAll('.nf-ren-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = db.buildings.find((x) => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        openMarkRenovatedModal(db, b, () => {
          if (typeof onDBChanged === 'function') onDBChanged();
        });
      });
    });
  };

  draw();
}
