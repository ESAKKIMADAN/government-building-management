import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip
} from 'chart.js';
import { getActiveDistrict } from './config.js';
import {
  calculateNextDueDate,
  formatDisplayDate,
  formatINR,
  generateNextId,
  getDistrictBuildings,
  getDistrictExpenditures,
  getDistrictWorkOrders,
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

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

let budgetChartInstance = null;

export function renderContractors(container, db, user, navigate) {
  const dist = getActiveDistrict();

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const workOrders = getDistrictWorkOrders(db);

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Contractor Management' }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Contractor Management</h1>
          <p class="page-subtitle">Empaneled contractors directory &amp; work order assignment for ${escapeHTML(dist.name)} District</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-contractor">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Register Contractor
        </button>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Contractor ID</th>
                <th>Company &amp; Contact</th>
                <th>Registration No</th>
                <th>Specialization</th>
                <th>District Projects</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${db.contractors
                .map((c) => {
                  const orders = workOrders.filter((w) => w.contractorId === c.id);
                  return `
                    <tr>
                      <td><strong>${escapeHTML(c.id)}</strong></td>
                      <td>
                        <strong>${escapeHTML(c.companyName)}</strong>
                        <div style="font-size:12px;color:var(--text-secondary);">${escapeHTML(c.contactPerson)} &bull; ${escapeHTML(c.phone)}</div>
                        <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(c.email)}</div>
                      </td>
                      <td><code>${escapeHTML(c.registrationNo)}</code></td>
                      <td style="font-size:12.5px;">${escapeHTML(c.specialization)}</td>
                      <td><strong>${orders.length}</strong> Assigned</td>
                      <td>${renderBadge(c.status)}</td>
                      <td>
                        <button type="button" class="btn btn-secondary btn-sm assign-wo-btn" data-id="${escapeHTML(c.id)}">
                          Assign Work Order
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();
    if (typeof navigate === 'function') bindBreadcrumbEvents(container, navigate);

    document.getElementById('btn-add-contractor')?.addEventListener('click', () => {
      openModal({
        title: `Register Contractor (${dist.name} District)`,
        bodyHTML: `
          <form id="ctr-add-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Company Name <span class="req">*</span></label>
                <input type="text" class="form-control" id="ct-comp" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Person <span class="req">*</span></label>
                <input type="text" class="form-control" id="ct-person" required />
              </div>
              <div class="form-group">
                <label class="form-label">Phone <span class="req">*</span></label>
                <input type="text" class="form-control" id="ct-phone" required />
              </div>
              <div class="form-group">
                <label class="form-label">Email <span class="req">*</span></label>
                <input type="email" class="form-control" id="ct-email" required />
              </div>
              <div class="form-group">
                <label class="form-label">PWD Registration No <span class="req">*</span></label>
                <input type="text" class="form-control" id="ct-reg" placeholder="PWD-${escapeHTML(dist.code)}-CLS1-XXX" required />
              </div>
              <div class="form-group">
                <label class="form-label">Specialization</label>
                <input type="text" class="form-control" id="ct-spec" value="Civil &amp; Renovation Works" />
              </div>
              <div class="form-group full-width">
                <label class="form-label">Address <span class="req">*</span></label>
                <textarea rows="2" class="form-control" id="ct-addr" required></textarea>
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Register Contractor</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('ctr-add-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const seq = String(db.contractors.length + 1).padStart(3, '0');
            const newCtr = {
              id: `CTR-${dist.code}-${seq}`,
              companyName: document.getElementById('ct-comp').value.trim(),
              contactPerson: document.getElementById('ct-person').value.trim(),
              phone: document.getElementById('ct-phone').value.trim(),
              email: document.getElementById('ct-email').value.trim(),
              registrationNo: document.getElementById('ct-reg').value.trim(),
              specialization: document.getElementById('ct-spec').value.trim(),
              address: document.getElementById('ct-addr').value.trim(),
              status: 'Active'
            };
            db.contractors.unshift(newCtr);
            logActivity(db, user.name, `Registered contractor ${newCtr.companyName}`, newCtr.id);
            saveDB(db);
            close();
            showToast(`Contractor ${newCtr.id} registered.`, 'success');
            draw();
          });
        }
      });
    });

    container.querySelectorAll('.assign-wo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ctr = db.contractors.find((x) => x.id === btn.getAttribute('data-id'));
        if (!ctr) return;
        openModal({
          title: `Assign Work Order — ${ctr.companyName}`,
          bodyHTML: `
            <form id="direct-wo-form">
              <div class="form-grid">
                <div class="form-group full-width">
                  <label class="form-label">Target Building (${escapeHTML(dist.name)})</label>
                  <select class="form-control" id="dw-bldg">
                    ${buildings.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)} (${escapeHTML(b.taluk)})</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Maintenance Category</label>
                  <select class="form-control" id="dw-cat">
                    ${MAINTENANCE_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Target Date</label>
                  <input type="date" class="form-control" id="dw-date" value="${getTodayISO()}" required />
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Approved Budget (₹)</label>
                  <input type="number" class="form-control" id="dw-budget" value="200000" min="1" required />
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-primary">Issue Work Order</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('direct-wo-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              const bId = document.getElementById('dw-bldg').value;
              const b = buildings.find((x) => x.id === bId);
              const budget = Number(document.getElementById('dw-budget').value);
              const wo = {
                id: generateNextId('WO', db.workOrders),
                complaintId: '',
                buildingId: bId,
                category: document.getElementById('dw-cat').value,
                contractorId: ctr.id,
                contractorName: ctr.companyName,
                assignedDate: getTodayISO(),
                targetDate: document.getElementById('dw-date').value,
                approvedBudget: budget,
                progress: 0,
                status: 'Assigned',
                notes: 'Assigned from Contractor Management module.'
              };
              db.workOrders.unshift(wo);
              db.expenditures.unshift({
                id: generateNextId('EXP', db.expenditures),
                workOrderId: wo.id,
                buildingId: bId,
                department: b?.department || 'Public Works Department (PWD)',
                district: dist.name,
                taluk: b?.taluk || '',
                financialYear: '2026-27',
                month: 'Dec 2026',
                estimatedCost: budget,
                approvedBudget: budget,
                actualExpenditure: 0,
                paymentStatus: 'Budget Approved'
              });
              logActivity(db, user.name, `Issued ${wo.id} to ${ctr.companyName}`, bId);
              saveDB(db);
              close();
              showToast(`Work Order ${wo.id} issued.`, 'success');
              draw();
            });
          }
        });
      });
    });
  };

  draw();
}

export function renderWorkProgress(container, db, user, navigate) {
  const dist = getActiveDistrict();
  let statusFilter = 'All';

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const workOrders = getDistrictWorkOrders(db);

    const scoped = workOrders.filter((w) => {
      if (user.role === 'Contractor' && w.contractorId !== user.contractorId) return false;
      if (statusFilter !== 'All' && w.status !== statusFilter) return false;
      return true;
    });

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Renovation & Work Progress' }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Work Progress</h1>
          <p class="page-subtitle">Monitor contractor execution, update physical progress &amp; verify completed works in ${escapeHTML(dist.name)}</p>
        </div>
      </div>

      <div class="filter-bar">
        <select class="form-control" id="wo-status-filter">
          <option value="All">All Work Order Statuses</option>
          ${['Assigned', 'Work in Progress', 'Completed', 'Verified'].map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Work Order</th>
                <th>Building &amp; Taluk</th>
                <th>Contractor</th>
                <th>Target Date</th>
                <th>Budget</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                scoped.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No work orders found.</td></tr>'
                  : scoped
                      .map((w) => {
                        const b = buildings.find((x) => x.id === w.buildingId);
                        return `
                          <tr>
                            <td><strong>${escapeHTML(w.id)}</strong></td>
                            <td>
                              <strong>${escapeHTML(b?.name || w.buildingId)}</strong>
                              <div style="font-size:12px;color:var(--text-secondary);">${escapeHTML(w.category)} &bull; ${escapeHTML(b?.taluk || '')} Taluk</div>
                              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(w.notes || '')}</div>
                            </td>
                            <td style="font-size:12.5px;">${escapeHTML(w.contractorName)}</td>
                            <td style="white-space:nowrap;">${formatDisplayDate(w.targetDate)}</td>
                            <td>${formatINR(w.approvedBudget)}</td>
                            <td style="min-width:130px;">
                              <div style="display:flex;align-items:center;gap:8px;">
                                <div class="progress-track">
                                  <div class="progress-fill ${w.progress >= 100 ? 'complete' : ''}" style="width:${w.progress}%;"></div>
                                </div>
                                <span style="font-size:12px;font-weight:700;">${w.progress}%</span>
                              </div>
                            </td>
                            <td>${renderBadge(w.status)}</td>
                            <td>
                              <div style="display:flex;gap:6px;">
                                ${
                                  w.status !== 'Verified'
                                    ? `<button type="button" class="btn btn-primary btn-sm upd-wo-btn" data-id="${escapeHTML(w.id)}">Update</button>`
                                    : ''
                                }
                                ${
                                  w.status === 'Completed' && user.role !== 'Contractor'
                                    ? `<button type="button" class="btn btn-success btn-sm ver-wo-btn" data-id="${escapeHTML(w.id)}">Verify</button>`
                                    : ''
                                }
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();
    if (typeof navigate === 'function') bindBreadcrumbEvents(container, navigate);

    document.getElementById('wo-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('.upd-wo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = db.workOrders.find((x) => x.id === btn.getAttribute('data-id'));
        if (!w) return;
        openModal({
          title: `Update Work Progress — ${w.id}`,
          bodyHTML: `
            <form id="wo-prog-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Progress % (<span id="pct-lbl">${w.progress}</span>%)</label>
                  <input type="range" min="0" max="100" step="5" id="wp-pct" value="${w.progress}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select class="form-control" id="wp-stat">
                    <option value="Assigned" ${w.status === 'Assigned' ? 'selected' : ''}>Assigned</option>
                    <option value="Work in Progress" ${w.status === 'Work in Progress' ? 'selected' : ''}>Work in Progress</option>
                    <option value="Completed" ${w.status === 'Completed' ? 'selected' : ''}>Completed</option>
                  </select>
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Site Work Notes <span class="req">*</span></label>
                  <textarea rows="3" class="form-control" id="wp-notes" required>${escapeHTML(w.notes || '')}</textarea>
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-primary">Save Progress</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            const slider = document.getElementById('wp-pct');
            const lbl = document.getElementById('pct-lbl');
            const statSel = document.getElementById('wp-stat');
            slider?.addEventListener('input', () => {
              lbl.textContent = slider.value;
              if (Number(slider.value) === 100) statSel.value = 'Completed';
              else if (Number(slider.value) > 0) statSel.value = 'Work in Progress';
            });
            document.getElementById('wo-prog-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              w.progress = Number(slider.value);
              w.status = statSel.value;
              w.notes = document.getElementById('wp-notes').value.trim();
              if (w.complaintId) {
                const cmp = db.complaints.find((c) => c.id === w.complaintId);
                if (cmp) cmp.status = w.status;
              }
              logActivity(db, user.name, `Updated ${w.id} progress (${w.progress}%)`, w.buildingId);
              saveDB(db);
              close();
              showToast(`Work order ${w.id} updated.`, 'success');
              draw();
            });
          }
        });
      });
    });

    container.querySelectorAll('.ver-wo-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = db.workOrders.find((x) => x.id === btn.getAttribute('data-id'));
        if (!w) return;
        const today = getTodayISO();
        w.status = 'Verified';
        w.progress = 100;
        if (w.complaintId) {
          const cmp = db.complaints.find((c) => c.id === w.complaintId);
          if (cmp) cmp.status = 'Verified';
        }
        const sched = db.schedules.find((s) => s.buildingId === w.buildingId && s.category === w.category);
        if (sched) {
          sched.lastCompletedDate = today;
          sched.nextDueDate = calculateNextDueDate(today, sched.intervalValue, sched.intervalUnit);
          sched.completed = true;
        }
        const exp = db.expenditures.find((e) => e.workOrderId === w.id);
        if (exp) {
          exp.actualExpenditure = exp.approvedBudget;
          exp.paymentStatus = 'Final Bill Cleared (Demo)';
        }
        logActivity(db, user.name, `Verified & closed ${w.id}`, w.buildingId);
        saveDB(db);
        showToast(`Work order ${w.id} verified and closed.`, 'success');
        draw();
      });
    });
  };

  draw();
}

export function renderBudget(container, db, user, navigate) {
  const dist = getActiveDistrict();
  if (budgetChartInstance) {
    budgetChartInstance.destroy();
    budgetChartInstance = null;
  }

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const expenditures = getDistrictExpenditures(db);

    const est = expenditures.reduce((s, e) => s + (e.estimatedCost || 0), 0);
    const app = expenditures.reduce((s, e) => s + (e.approvedBudget || 0), 0);
    const act = expenditures.reduce((s, e) => s + (e.actualExpenditure || 0), 0);
    const util = app > 0 ? Math.round((act / app) * 100) : 0;

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Budget & Expenditure' }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Budget &amp; Expenditure</h1>
          <p class="page-subtitle">Sanctioned budgets &amp; expenditure ledger for ${escapeHTML(dist.name)} District (Prototype Only)</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-exp">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Add Expenditure Entry
        </button>
      </div>

      <div class="summary-grid">
        <div class="summary-card">
          <div>
            <div class="summary-label">Total Estimated Cost</div>
            <div class="summary-value">${formatINR(est)}</div>
          </div>
          <div class="summary-icon"><i data-lucide="indian-rupee" style="width:20px;height:20px;"></i></div>
        </div>
        <div class="summary-card accent-blue">
          <div>
            <div class="summary-label">Approved Budget</div>
            <div class="summary-value">${formatINR(app)}</div>
          </div>
          <div class="summary-icon"><i data-lucide="wallet" style="width:20px;height:20px;"></i></div>
        </div>
        <div class="summary-card accent-green">
          <div>
            <div class="summary-label">Actual Expenditure</div>
            <div class="summary-value">${formatINR(act)}</div>
          </div>
          <div class="summary-icon"><i data-lucide="trending-up" style="width:20px;height:20px;"></i></div>
        </div>
        <div class="summary-card accent-gold">
          <div>
            <div class="summary-label">Budget Utilization</div>
            <div class="summary-value">${util}%</div>
          </div>
          <div class="summary-icon"><i data-lucide="pie-chart" style="width:20px;height:20px;"></i></div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <h3 class="card-title">Department-wise Expenditure in ${escapeHTML(dist.name)} (₹ Thousands)</h3>
        </div>
        <div class="card-body">
          <div class="chart-box"><canvas id="budget-dept-chart"></canvas></div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">District Expenditure Ledger</h3>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Work Order</th>
                <th>Building &amp; Taluk</th>
                <th>Department</th>
                <th>FY / Month</th>
                <th>Estimated</th>
                <th>Approved</th>
                <th>Actual</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${expenditures
                .map((e) => {
                  const b = buildings.find((x) => x.id === e.buildingId);
                  return `
                    <tr>
                      <td><strong>${escapeHTML(e.workOrderId)}</strong></td>
                      <td>
                        <strong>${escapeHTML(b?.name || e.buildingId)}</strong>
                        <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(b?.taluk || e.taluk || '')} Taluk</div>
                      </td>
                      <td style="font-size:12px;">${escapeHTML(e.department)}</td>
                      <td style="white-space:nowrap;font-size:12px;">${escapeHTML(e.financialYear)} (${escapeHTML(e.month)})</td>
                      <td>${formatINR(e.estimatedCost)}</td>
                      <td>${formatINR(e.approvedBudget)}</td>
                      <td><strong>${formatINR(e.actualExpenditure)}</strong></td>
                      <td>${renderBadge(e.paymentStatus)}</td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    refreshIcons();
    if (typeof navigate === 'function') bindBreadcrumbEvents(container, navigate);

    const deptAgg = {};
    expenditures.forEach((e) => {
      const k = (e.department || 'Other').replace(' Department', '');
      if (!deptAgg[k]) deptAgg[k] = { app: 0, act: 0 };
      deptAgg[k].app += Math.round((e.approvedBudget || 0) / 1000);
      deptAgg[k].act += Math.round((e.actualExpenditure || 0) / 1000);
    });

    if (budgetChartInstance) budgetChartInstance.destroy();
    const ctx = document.getElementById('budget-dept-chart');
    if (ctx) {
      budgetChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: Object.keys(deptAgg),
          datasets: [
            { label: 'Approved (₹K)', data: Object.values(deptAgg).map((v) => v.app), backgroundColor: '#17365D' },
            { label: 'Actual (₹K)', data: Object.values(deptAgg).map((v) => v.act), backgroundColor: '#059669' }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }

    document.getElementById('btn-add-exp')?.addEventListener('click', () => {
      openModal({
        title: `Add Expenditure Entry (${dist.name})`,
        bodyHTML: `
          <form id="exp-add-form">
            <div class="form-grid">
              <div class="form-group full-width">
                <label class="form-label">Building</label>
                <select class="form-control" id="ex-bldg">
                  ${buildings.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)} (${escapeHTML(b.taluk)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Work Order No <span class="req">*</span></label>
                <input type="text" class="form-control" id="ex-wo" placeholder="WO-2026-00XX" required />
              </div>
              <div class="form-group">
                <label class="form-label">Payment Status</label>
                <select class="form-control" id="ex-stat">
                  <option value="Budget Approved">Budget Approved</option>
                  <option value="Partial Certified (Demo)">Partial Certified (Demo)</option>
                  <option value="Final Bill Cleared (Demo)">Final Bill Cleared (Demo)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Approved Budget (₹)</label>
                <input type="number" class="form-control" id="ex-app" value="200000" min="0" required />
              </div>
              <div class="form-group">
                <label class="form-label">Actual Expenditure (₹)</label>
                <input type="number" class="form-control" id="ex-act" value="150000" min="0" required />
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Save Record</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('exp-add-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const bId = document.getElementById('ex-bldg').value;
            const b = buildings.find((x) => x.id === bId);
            const appVal = Number(document.getElementById('ex-app').value);
            const actVal = Number(document.getElementById('ex-act').value);
            const rec = {
              id: generateNextId('EXP', db.expenditures),
              workOrderId: document.getElementById('ex-wo').value.trim(),
              buildingId: bId,
              department: b?.department || 'Public Works Department (PWD)',
              district: dist.name,
              taluk: b?.taluk || '',
              financialYear: '2026-27',
              month: 'Dec 2026',
              estimatedCost: appVal,
              approvedBudget: appVal,
              actualExpenditure: actVal,
              paymentStatus: document.getElementById('ex-stat').value
            };
            db.expenditures.unshift(rec);
            logActivity(db, user.name, `Logged expenditure ${rec.workOrderId}`, bId);
            saveDB(db);
            close();
            showToast('Expenditure record saved.', 'success');
            draw();
          });
        }
      });
    });
  };

  draw();
}
