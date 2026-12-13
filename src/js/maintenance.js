import { getActiveDistrict } from './config.js';
import {
  calculateNextDueDate,
  computeScheduleStatus,
  formatDisplayDate,
  formatINR,
  generateNextId,
  getDaysBetween,
  getDistrictBuildings,
  getDistrictSchedules,
  getTodayISO,
  logActivity,
  MAINTENANCE_CATEGORIES,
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

export function renderMaintenanceScheduling(container, db, user, filterPreset = 'All', navigate) {
  const dist = getActiveDistrict();
  let statusFilter = filterPreset;
  let catFilter = 'All';

  const reminderDays = db.settings?.reminderDays ?? 30;

  const draw = () => {
    const today = getTodayISO();
    const buildings = getDistrictBuildings(db);
    const schedules = getDistrictSchedules(db);

    const enriched = schedules.map((s) => {
      const b = buildings.find((x) => x.id === s.buildingId);
      const status = computeScheduleStatus(s, reminderDays);
      const daysDelta = getDaysBetween(today, s.nextDueDate);
      return {
        ...s,
        buildingName: b?.name || s.buildingId,
        taluk: b?.taluk || '',
        status,
        daysDelta
      };
    });

    const filtered = enriched.filter((s) => {
      if (statusFilter === 'UpcomingGroup' && !['Upcoming', 'Due Soon'].includes(s.status)) return false;
      else if (statusFilter !== 'All' && statusFilter !== 'UpcomingGroup' && s.status !== statusFilter) return false;
      if (catFilter !== 'All' && s.category !== catFilter) return false;
      return true;
    });

    const pageTitle =
      filterPreset === 'UpcomingGroup'
        ? `${dist.name} District — Upcoming Maintenance`
        : filterPreset === 'Overdue'
          ? `${dist.name} District — Overdue Maintenance`
          : `${dist.name} District — Maintenance Scheduling`;

    const bcLabel =
      filterPreset === 'UpcomingGroup'
        ? 'Upcoming Maintenance'
        : filterPreset === 'Overdue'
          ? 'Overdue Maintenance'
          : 'Maintenance Scheduling';

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: bcLabel }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(pageTitle)}</h1>
          <p class="page-subtitle">
            District-specific periodic maintenance schedules with automatic next due date calculation (${reminderDays}-day threshold)
          </p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-schedule">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Create Maintenance Schedule
        </button>
      </div>

      <div class="filter-bar">
        <select class="form-control" id="sched-status-filter">
          <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
          <option value="UpcomingGroup" ${statusFilter === 'UpcomingGroup' ? 'selected' : ''}>Upcoming &amp; Due Soon</option>
          <option value="Upcoming" ${statusFilter === 'Upcoming' ? 'selected' : ''}>Upcoming</option>
          <option value="Due Soon" ${statusFilter === 'Due Soon' ? 'selected' : ''}>Due Soon</option>
          <option value="Overdue" ${statusFilter === 'Overdue' ? 'selected' : ''}>Overdue</option>
          <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>

        <select class="form-control" id="sched-cat-filter">
          <option value="All">All Maintenance Categories</option>
          ${MAINTENANCE_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}" ${catFilter === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building &amp; Taluk</th>
                <th>Category</th>
                <th>Last Completed</th>
                <th>Interval</th>
                <th>Next Due Date</th>
                <th>Est. Cost</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No maintenance schedules match the current filter.</td></tr>'
                  : filtered
                      .map(
                        (s) => `
                  <tr>
                    <td>
                      <strong>${escapeHTML(s.buildingName)}</strong>
                      <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(s.buildingId)} &bull; ${escapeHTML(s.taluk)} Taluk</div>
                    </td>
                    <td>
                      <strong>${escapeHTML(s.category)}</strong>
                      <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(s.remarks || '')}</div>
                    </td>
                    <td>${formatDisplayDate(s.lastCompletedDate)}</td>
                    <td>${s.intervalValue} ${escapeHTML(s.intervalUnit)}</td>
                    <td>
                      <strong>${formatDisplayDate(s.nextDueDate)}</strong>
                      <div style="font-size:11.5px;color:${s.daysDelta < 0 && !s.completed ? '#B91C1C' : 'var(--text-muted)'};">
                        ${
                          s.completed
                            ? 'Verified &amp; Closed'
                            : s.daysDelta < 0
                              ? `${Math.abs(s.daysDelta)} days overdue`
                              : `In ${s.daysDelta} days`
                        }
                      </div>
                    </td>
                    <td>${formatINR(s.estimatedCost)}</td>
                    <td>${renderBadge(s.status)}</td>
                    <td>
                      ${
                        !s.completed
                          ? `<button type="button" class="btn btn-success btn-sm mark-done-btn" data-id="${escapeHTML(s.id)}">Mark Done</button>`
                          : '<span style="font-size:12px;color:#059669;font-weight:600;">Verified</span>'
                      }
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
    if (typeof navigate === 'function') bindBreadcrumbEvents(container, navigate);

    document.getElementById('sched-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });
    document.getElementById('sched-cat-filter')?.addEventListener('change', (e) => {
      catFilter = e.target.value;
      draw();
    });

    document.getElementById('btn-new-schedule')?.addEventListener('click', () => {
      openScheduleCreateModal(db, user, draw);
    });

    container.querySelectorAll('.mark-done-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const sched = db.schedules.find((x) => x.id === id);
        if (!sched) return;
        const todayStr = getTodayISO();
        sched.completed = true;
        sched.lastCompletedDate = todayStr;
        sched.nextDueDate = calculateNextDueDate(todayStr, sched.intervalValue, sched.intervalUnit);
        logActivity(db, user.name, `Marked ${sched.category} completed`, sched.buildingId);
        saveDB(db);
        showToast(`Schedule ${sched.id} verified completed; next due date set to ${sched.nextDueDate}.`, 'success');
        draw();
      });
    });
  };

  draw();
}

function openScheduleCreateModal(db, user, onSaved) {
  const buildings = getDistrictBuildings(db);
  const defaultLast = '2022-06-15';
  const defaultNext = calculateNextDueDate(defaultLast, 5, 'years');
  const firstBldg = buildings[0];

  openModal({
    title: 'Create Periodic Maintenance Schedule',
    bodyHTML: `
      <form id="create-schedule-form">
        <div class="form-grid">
          <div class="form-group full-width">
            <label class="form-label">District Building <span class="req">*</span></label>
            <select class="form-control" id="sc-bldg">
              ${buildings.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)} (${escapeHTML(b.taluk)})</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Maintenance Category <span class="req">*</span></label>
            <select class="form-control" id="sc-cat">
              ${MAINTENANCE_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Last Completed Date <span class="req">*</span></label>
            <input type="date" class="form-control" id="sc-last" value="${defaultLast}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Maintenance Interval <span class="req">*</span></label>
            <div style="display:flex;gap:8px;">
              <input type="number" class="form-control" id="sc-int-val" min="1" max="120" value="5" style="width:90px;" required />
              <select class="form-control" id="sc-int-unit">
                <option value="years">Years</option>
                <option value="months">Months</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Next Due Date (Auto-Calculated)</label>
            <input type="date" class="form-control" id="sc-next" value="${defaultNext}" readonly />
          </div>

          <div class="form-group">
            <label class="form-label">Estimated Cost (₹)</label>
            <input type="number" class="form-control" id="sc-cost" min="0" value="350000" required />
          </div>

          <div class="form-group">
            <label class="form-label">Assigned Sub-Division Engineer</label>
            <input type="text" class="form-control" id="sc-eng" value="${escapeHTML(firstBldg?.assignedEngineer || 'Er. P. Vigneshwaran')}" required />
          </div>

          <div class="form-group full-width">
            <label class="form-label">Remarks</label>
            <textarea rows="2" class="form-control" id="sc-remarks" placeholder="Work scope or cycle remarks..."></textarea>
          </div>
        </div>

        <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
          <button type="submit" class="btn btn-primary">Save Maintenance Schedule</button>
        </div>
      </form>
    `,
    onMount: (close) => {
      const recalc = () => {
        const last = document.getElementById('sc-last').value;
        const val = document.getElementById('sc-int-val').value;
        const unit = document.getElementById('sc-int-unit').value;
        document.getElementById('sc-next').value = calculateNextDueDate(last, val, unit);
      };
      document.getElementById('sc-last')?.addEventListener('change', recalc);
      document.getElementById('sc-int-val')?.addEventListener('input', recalc);
      document.getElementById('sc-int-unit')?.addEventListener('change', recalc);

      document.getElementById('sc-bldg')?.addEventListener('change', (e) => {
        const b = buildings.find((x) => x.id === e.target.value);
        if (b) document.getElementById('sc-eng').value = b.assignedEngineer;
      });

      document.getElementById('create-schedule-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const newSched = {
          id: generateNextId('SCH', db.schedules),
          buildingId: document.getElementById('sc-bldg').value,
          category: document.getElementById('sc-cat').value,
          lastCompletedDate: document.getElementById('sc-last').value,
          intervalValue: Number(document.getElementById('sc-int-val').value),
          intervalUnit: document.getElementById('sc-int-unit').value,
          nextDueDate: document.getElementById('sc-next').value,
          estimatedCost: Number(document.getElementById('sc-cost').value),
          assignedEngineer: document.getElementById('sc-eng').value.trim(),
          remarks: document.getElementById('sc-remarks').value.trim(),
          completed: false
        };
        db.schedules.unshift(newSched);
        logActivity(db, user.name, `Scheduled ${newSched.category}`, newSched.buildingId);
        saveDB(db);
        close();
        showToast(`Schedule ${newSched.id} created (Due: ${newSched.nextDueDate}).`, 'success');
        onSaved();
      });
    }
  });
}
