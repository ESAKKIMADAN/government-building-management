import { getActiveDistrict } from './config.js';
import {
  formatDisplayDate,
  formatINR,
  generateNextId,
  getDistrictBuildings,
  getDistrictComplaints,
  getTodayISO,
  logActivity,
  MAINTENANCE_CATEGORIES,
  REQUEST_STATUSES,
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

export function renderComplaints(container, db, user, navigate) {
  const dist = getActiveDistrict();
  let searchQ = '';
  let statusFilter = 'All';

  const draw = () => {
    const q = searchQ.trim().toLowerCase();
    const buildings = getDistrictBuildings(db);
    const complaints = getDistrictComplaints(db);

    const filtered = complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      const b = buildings.find((x) => x.id === c.buildingId);
      if (
        q &&
        !c.id.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q) &&
        !(b?.name || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Repair Complaints' }])}
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Maintenance Complaints</h1>
          <p class="page-subtitle">Submit and track repair complaints for government buildings in ${escapeHTML(dist.name)} District</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-submit-complaint">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Submit Complaint
        </button>
      </div>

      <div class="filter-bar">
        <input type="text" class="form-control search-control" id="cmp-search" placeholder="Search by Complaint ID, Building, or Category..." value="${escapeHTML(searchQ)}" />
        <select class="form-control" id="cmp-status-filter">
          <option value="All">All Statuses</option>
          ${REQUEST_STATUSES.map((st) => `<option value="${escapeHTML(st)}" ${statusFilter === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Building &amp; Taluk</th>
                <th>Category &amp; Problem Description</th>
                <th>Date</th>
                <th>Submitted By</th>
                <th>Est. Cost</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No maintenance complaints found.</td></tr>'
                  : filtered
                      .map((c) => {
                        const b = buildings.find((x) => x.id === c.buildingId);
                        return `
                          <tr>
                            <td><strong>${escapeHTML(c.id)}</strong></td>
                            <td>
                              <strong>${escapeHTML(b?.name || c.buildingId)}</strong>
                              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(c.buildingId)} &bull; ${escapeHTML(b?.taluk || '')}</div>
                            </td>
                            <td style="max-width:280px;">
                              <strong>${escapeHTML(c.category)}</strong>
                              <div style="font-size:12px;color:var(--text-secondary);">${escapeHTML(c.description)}</div>
                            </td>
                            <td style="white-space:nowrap;">${formatDisplayDate(c.date)}</td>
                            <td style="font-size:12.5px;">
                              <div>${escapeHTML(c.submittedBy)}</div>
                              <div style="font-size:11px;color:var(--text-muted);">${escapeHTML(c.contact)}</div>
                            </td>
                            <td>${c.estimatedCost ? formatINR(c.estimatedCost) : '—'}</td>
                            <td>${renderBadge(c.status)}</td>
                            <td>
                              <button type="button" class="btn btn-secondary btn-sm view-cmp-btn" data-id="${escapeHTML(c.id)}">
                                Update / View
                              </button>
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

    document.getElementById('cmp-search')?.addEventListener('input', (e) => {
      searchQ = e.target.value;
      draw();
      const inp = document.getElementById('cmp-search');
      inp?.focus();
      inp?.setSelectionRange(searchQ.length, searchQ.length);
    });
    document.getElementById('cmp-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });

    document.getElementById('btn-submit-complaint')?.addEventListener('click', () => {
      openModal({
        title: `Submit Maintenance Complaint (${dist.name} District)`,
        bodyHTML: `
          <form id="cmp-create-form">
            <div class="form-grid">
              <div class="form-group full-width">
                <label class="form-label">Government Building <span class="req">*</span></label>
                <select class="form-control" id="cp-bldg">
                  ${buildings.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)} (${escapeHTML(b.taluk)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Problem Category <span class="req">*</span></label>
                <select class="form-control" id="cp-cat">
                  ${MAINTENANCE_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Date of Complaint <span class="req">*</span></label>
                <input type="date" class="form-control" id="cp-date" value="${getTodayISO()}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contact Info <span class="req">*</span></label>
                <input type="text" class="form-control" id="cp-contact" placeholder="+91 98400 XXXXX" required />
              </div>
              <div class="form-group">
                <label class="form-label">Rough Estimate (₹, optional)</label>
                <input type="number" class="form-control" id="cp-est" min="0" value="0" />
              </div>
              <div class="form-group full-width">
                <label class="form-label">Problem Description <span class="req">*</span></label>
                <textarea rows="3" class="form-control" id="cp-desc" placeholder="Floor, room number, and issue severity..." required></textarea>
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Submit Complaint</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('cmp-create-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const cmp = {
              id: generateNextId('CMP', db.complaints),
              buildingId: document.getElementById('cp-bldg').value,
              category: document.getElementById('cp-cat').value,
              date: document.getElementById('cp-date').value,
              submittedBy: user.name,
              contact: document.getElementById('cp-contact').value.trim(),
              estimatedCost: Number(document.getElementById('cp-est').value) || 0,
              approvedBudget: 0,
              description: document.getElementById('cp-desc').value.trim(),
              status: 'Submitted',
              remarks: `Submitted by ${user.name} (${user.role}).`
            };
            db.complaints.unshift(cmp);
            logActivity(db, user.name, `Submitted complaint ${cmp.id}`, cmp.buildingId);
            saveDB(db);
            close();
            showToast(`Complaint ${cmp.id} submitted.`, 'success');
            draw();
          });
        }
      });
    });

    container.querySelectorAll('.view-cmp-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const c = db.complaints.find((x) => x.id === id);
        if (!c) return;
        const b = buildings.find((x) => x.id === c.buildingId);

        openModal({
          title: `Complaint Details — ${c.id}`,
          bodyHTML: `
            <div class="form-grid" style="margin-bottom:14px;">
              <div>
                <div style="font-size:11.5px;color:var(--text-muted);">Building</div>
                <strong>${escapeHTML(b?.name || c.buildingId)}</strong>
              </div>
              <div>
                <div style="font-size:11.5px;color:var(--text-muted);">Current Status</div>
                ${renderBadge(c.status)}
              </div>
              <div class="full-width">
                <div style="font-size:11.5px;color:var(--text-muted);">Description</div>
                <div>${escapeHTML(c.description)}</div>
              </div>
              <div class="full-width">
                <div style="font-size:11.5px;color:var(--text-muted);">Latest Remarks</div>
                <div>${escapeHTML(c.remarks || '—')}</div>
              </div>
            </div>
            <form id="cmp-update-form" style="border-top:1px solid var(--border-light);padding-top:14px;">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Update Status</label>
                  <select class="form-control" id="cu-status">
                    ${REQUEST_STATUSES.map((st) => `<option value="${escapeHTML(st)}" ${c.status === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Estimated Cost (₹)</label>
                  <input type="number" class="form-control" id="cu-est" value="${c.estimatedCost || 0}" min="0" />
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Official Remark</label>
                  <textarea rows="2" class="form-control" id="cu-rem" required>${escapeHTML(c.remarks || '')}</textarea>
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-primary">Save Update</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('cmp-update-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              c.status = document.getElementById('cu-status').value;
              c.estimatedCost = Number(document.getElementById('cu-est').value) || 0;
              c.remarks = document.getElementById('cu-rem').value.trim();
              logActivity(db, user.name, `Updated ${c.id} to ${c.status}`, c.buildingId);
              saveDB(db);
              close();
              showToast(`Complaint ${c.id} updated.`, 'success');
              draw();
            });
          }
        });
      });
    });
  };

  draw();
}
