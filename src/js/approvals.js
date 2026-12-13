import { getActiveDistrict } from './config.js';
import {
  formatDisplayDate,
  formatINR,
  generateNextId,
  getDistrictBuildings,
  getDistrictComplaints,
  getDistrictInspections,
  getTodayISO,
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

export function renderApprovals(container, db, user, navigate, filterMode = 'All') {
  const dist = getActiveDistrict();

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const allComplaints = getDistrictComplaints(db);
    const allInspections = getDistrictInspections(db);

    const complaints = allComplaints.filter((c) => {
      if (filterMode === 'Pending') return ['Submitted', 'Under Review'].includes(c.status);
      if (filterMode === 'Completed') return ['Approved', 'Rejected', 'Assigned', 'Work in Progress', 'Completed', 'Verified'].includes(c.status);
      return true;
    });

    const inspections = allInspections.filter((i) => {
      const st = i.approvalStatus || 'Pending Review';
      if (filterMode === 'Pending') return st === 'Pending Review';
      if (filterMode === 'Completed') return ['Approved', 'Rejected'].includes(st);
      return true;
    });

    const heading =
      filterMode === 'Pending'
        ? `${dist.name} District — Pending Approvals`
        : filterMode === 'Completed'
          ? `${dist.name} District — Completed Approvals`
          : `${dist.name} District — Approval Workflow`;

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: heading.replace(`${dist.name} District — `, '') }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(heading)}</h1>
          <p class="page-subtitle">Review repair requests &amp; structural inspection recommendations within ${escapeHTML(dist.name)} District</p>
        </div>
      </div>

      <!-- 1. Repair Request Approvals -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <h3 class="card-title">Repair &amp; Renovation Request Approvals</h3>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Building &amp; Taluk</th>
                <th>Category &amp; Description</th>
                <th>Est. Cost</th>
                <th>Approved Budget</th>
                <th>Status</th>
                <th>Workflow Actions</th>
              </tr>
            </thead>
            <tbody>
              ${complaints
                .map((c) => {
                  const b = buildings.find((x) => x.id === c.buildingId);
                  let actionsHTML = '<span style="font-size:12px;color:var(--text-muted);">Closed / Assigned</span>';
                  if (c.status === 'Submitted') {
                    actionsHTML = `
                      <button type="button" class="btn btn-secondary btn-sm act-review" data-id="${escapeHTML(c.id)}">Review</button>
                      <button type="button" class="btn btn-success btn-sm act-approve" data-id="${escapeHTML(c.id)}">Approve</button>
                      <button type="button" class="btn btn-danger btn-sm act-reject" data-id="${escapeHTML(c.id)}">Reject</button>
                    `;
                  } else if (c.status === 'Under Review') {
                    actionsHTML = `
                      <button type="button" class="btn btn-success btn-sm act-approve" data-id="${escapeHTML(c.id)}">Approve</button>
                      <button type="button" class="btn btn-danger btn-sm act-reject" data-id="${escapeHTML(c.id)}">Reject</button>
                    `;
                  } else if (c.status === 'Approved') {
                    actionsHTML = `
                      <button type="button" class="btn btn-primary btn-sm act-assign" data-id="${escapeHTML(c.id)}">Assign Contractor</button>
                    `;
                  }

                  return `
                    <tr>
                      <td><strong>${escapeHTML(c.id)}</strong></td>
                      <td>
                        <strong>${escapeHTML(b?.name || c.buildingId)}</strong>
                        <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(b?.taluk || '')} Taluk &bull; ${formatDisplayDate(c.date)}</div>
                      </td>
                      <td style="max-width:250px;">
                        <strong>${escapeHTML(c.category)}</strong>
                        <div style="font-size:12px;color:var(--text-secondary);">${escapeHTML(c.description)}</div>
                      </td>
                      <td>${formatINR(c.estimatedCost)}</td>
                      <td>${c.approvedBudget ? formatINR(c.approvedBudget) : '—'}</td>
                      <td>${renderBadge(c.status)}</td>
                      <td><div style="display:flex;gap:6px;flex-wrap:wrap;">${actionsHTML}</div></td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 2. Structural Inspection Recommendation Approvals -->
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Structural Inspection Recommendation Approvals</h3>
            <span class="card-subtitle">Approving "Demolition consideration" creates a formal Demolition Approval Pending proposal</span>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Inspection ID</th>
                <th>Building</th>
                <th>Condition</th>
                <th>Engineer Recommendation</th>
                <th>Approval Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${inspections
                .map((ins) => {
                  const b = buildings.find((x) => x.id === ins.buildingId);
                  return `
                    <tr>
                      <td><strong>${escapeHTML(ins.id)}</strong><div style="font-size:11px;color:var(--text-muted);">${formatDisplayDate(ins.inspectionDate)}</div></td>
                      <td><strong>${escapeHTML(b?.name || ins.buildingId)}</strong></td>
                      <td>${renderBadge(ins.structuralCondition)}</td>
                      <td><strong>${escapeHTML(ins.recommendedAction)}</strong></td>
                      <td>${renderBadge(ins.approvalStatus || 'Pending Review')}</td>
                      <td>
                        ${
                          (ins.approvalStatus || 'Pending Review') === 'Pending Review'
                            ? `
                              <div style="display:flex;gap:6px;">
                                <button type="button" class="btn btn-success btn-sm insp-app-btn" data-id="${escapeHTML(ins.id)}">Approve</button>
                                <button type="button" class="btn btn-danger btn-sm insp-rej-btn" data-id="${escapeHTML(ins.id)}">Reject</button>
                              </div>
                            `
                            : '<span style="font-size:12px;color:var(--text-muted);">Processed</span>'
                        }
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
    bindBreadcrumbEvents(container, navigate);

    // Inspection Recommendation Approvals
    container.querySelectorAll('.insp-app-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ins = db.inspections.find((i) => i.id === btn.getAttribute('data-id'));
        if (!ins) return;
        const b = db.buildings.find((x) => x.id === ins.buildingId);
        ins.approvalStatus = 'Approved';

        if (b) {
          if (ins.recommendedAction === 'Major renovation') {
            b.lifecycleStage = 'Major Renovation';
          } else if (ins.recommendedAction === 'Detailed structural assessment' || ins.recommendedAction === 'Restricted access pending safety review') {
            b.lifecycleStage = 'Structural Assessment Required';
          } else if (ins.recommendedAction === 'Demolition consideration') {
            b.lifecycleStage = 'Demolition Approval Pending';
            b.demolitionStatus = 'Approval Pending';
            db.demolitions = db.demolitions || [];
            if (!db.demolitions.some((d) => d.structuralAssessmentRef === ins.id)) {
              db.demolitions.unshift({
                id: generateNextId('DEM', db.demolitions),
                buildingId: ins.buildingId,
                structuralAssessmentRef: ins.id,
                engineerAssessment: ins.observations,
                justification: `Recommended from structural inspection ${ins.id}.`,
                supportingReport: ins.supportingReportName || '',
                photoName: ins.photoName || '',
                photoData: ins.photoData || '',
                approvalStatus: 'Approval Pending',
                approvalAuthority: 'District Collector & Chief Engineer (Buildings), PWD',
                approvalDate: '',
                contractorId: '',
                contractorName: '',
                estimatedCost: 450000,
                actualCost: 0,
                startDate: '',
                completionDate: '',
                completionReport: ''
              });
            }
          }
        }
        logActivity(db, user.name, `Approved inspection recommendation (${ins.recommendedAction})`, ins.buildingId);
        saveDB(db);
        showToast(`Inspection recommendation ${ins.id} approved.`, 'success');
        draw();
      });
    });

    container.querySelectorAll('.insp-rej-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ins = db.inspections.find((i) => i.id === btn.getAttribute('data-id'));
        if (!ins) return;
        ins.approvalStatus = 'Rejected';
        logActivity(db, user.name, `Rejected inspection recommendation ${ins.id}`, ins.buildingId);
        saveDB(db);
        showToast(`Inspection recommendation ${ins.id} rejected.`);
        draw();
      });
    });

    // Repair Request Approvals
    container.querySelectorAll('.act-review').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.complaints.find((x) => x.id === btn.getAttribute('data-id'));
        if (!c) return;
        c.status = 'Under Review';
        c.remarks = `Reviewed by ${user.name} on ${getTodayISO()}.`;
        logActivity(db, user.name, `Moved ${c.id} to Under Review`, c.buildingId);
        saveDB(db);
        showToast(`${c.id} marked Under Review.`, 'info');
        draw();
      });
    });

    container.querySelectorAll('.act-approve').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.complaints.find((x) => x.id === btn.getAttribute('data-id'));
        if (!c) return;
        openModal({
          title: `Approve Proposal — ${c.id}`,
          bodyHTML: `
            <form id="app-form">
              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label">Sanctioned Budget (₹) <span class="req">*</span></label>
                <input type="number" class="form-control" id="ap-budget" value="${c.estimatedCost || 150000}" min="1" required />
              </div>
              <div class="form-group" style="margin-bottom:14px;">
                <label class="form-label">Approval Remarks <span class="req">*</span></label>
                <textarea rows="2" class="form-control" id="ap-rem" required>Sanctioned under ${escapeHTML(dist.name)} PWD maintenance head.</textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-success">Confirm Approval</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('app-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              c.approvedBudget = Number(document.getElementById('ap-budget').value);
              c.status = 'Approved';
              c.remarks = document.getElementById('ap-rem').value.trim();
              logActivity(db, user.name, `Approved ${c.id} (${formatINR(c.approvedBudget)})`, c.buildingId);
              saveDB(db);
              close();
              showToast(`${c.id} approved.`, 'success');
              draw();
            });
          }
        });
      });
    });

    container.querySelectorAll('.act-reject').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.complaints.find((x) => x.id === btn.getAttribute('data-id'));
        if (!c) return;
        openModal({
          title: `Reject Proposal — ${c.id}`,
          bodyHTML: `
            <form id="rej-form">
              <div class="form-group" style="margin-bottom:14px;">
                <label class="form-label">Reason for Rejection <span class="req">*</span></label>
                <textarea rows="3" class="form-control" id="rj-rem" required></textarea>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-danger">Confirm Rejection</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('rej-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              c.status = 'Rejected';
              c.approvedBudget = 0;
              c.remarks = document.getElementById('rj-rem').value.trim();
              logActivity(db, user.name, `Rejected ${c.id}`, c.buildingId);
              saveDB(db);
              close();
              showToast(`${c.id} rejected.`);
              draw();
            });
          }
        });
      });
    });

    container.querySelectorAll('.act-assign').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.complaints.find((x) => x.id === btn.getAttribute('data-id'));
        if (!c) return;
        const b = buildings.find((x) => x.id === c.buildingId);
        openModal({
          title: `Assign Contractor — ${c.id}`,
          bodyHTML: `
            <form id="assign-ctr-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Select Contractor <span class="req">*</span></label>
                  <select class="form-control" id="as-ctr">
                    ${db.contractors.map((ct) => `<option value="${escapeHTML(ct.id)}">${escapeHTML(ct.companyName)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Target Completion Date <span class="req">*</span></label>
                  <input type="date" class="form-control" id="as-date" value="${getTodayISO()}" required />
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-primary">Issue Work Order</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('assign-ctr-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              const ctrId = document.getElementById('as-ctr').value;
              const ctr = db.contractors.find((x) => x.id === ctrId);
              const newWO = {
                id: generateNextId('WO', db.workOrders),
                complaintId: c.id,
                buildingId: c.buildingId,
                category: c.category,
                contractorId: ctrId,
                contractorName: ctr?.companyName || 'Contractor',
                assignedDate: getTodayISO(),
                targetDate: document.getElementById('as-date').value,
                approvedBudget: c.approvedBudget || c.estimatedCost,
                progress: 0,
                status: 'Assigned',
                notes: `Work order issued against ${c.id}.`
              };
              db.workOrders.unshift(newWO);
              db.expenditures.unshift({
                id: generateNextId('EXP', db.expenditures),
                workOrderId: newWO.id,
                buildingId: c.buildingId,
                department: b?.department || 'Public Works Department (PWD)',
                district: dist.name,
                taluk: b?.taluk || '',
                financialYear: '2026-27',
                month: 'Dec 2026',
                estimatedCost: c.estimatedCost || newWO.approvedBudget,
                approvedBudget: newWO.approvedBudget,
                actualExpenditure: 0,
                paymentStatus: 'Budget Approved'
              });
              c.status = 'Assigned';
              c.remarks = `Assigned ${newWO.id} to ${newWO.contractorName}.`;
              logActivity(db, user.name, `Issued ${newWO.id} to ${newWO.contractorName}`, c.buildingId);
              saveDB(db);
              close();
              showToast(`Work Order ${newWO.id} assigned.`, 'success');
              draw();
            });
          }
        });
      });
    });
  };

  draw();
}
