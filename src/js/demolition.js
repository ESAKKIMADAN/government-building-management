import { getActiveDistrict } from './config.js';
import {
  formatDisplayDate,
  formatINR,
  generateNextId,
  getDistrictBuildings,
  getDistrictDemolitions,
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

export function renderDemolitionPage(container, db, user, navigate, onViewBuilding) {
  const dist = getActiveDistrict();
  let statusFilter = 'All';

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const demolitions = getDistrictDemolitions(db);
    const inspections = getDistrictInspections(db);

    const filtered = demolitions.filter((d) => statusFilter === 'All' || d.approvalStatus === statusFilter);
    const pendingCount = demolitions.filter((d) => d.approvalStatus === 'Approval Pending').length;
    const approvedCount = demolitions.filter((d) => d.approvalStatus === 'Approved for Demolition').length;
    const demolishedCount = demolitions.filter((d) => d.approvalStatus === 'Demolished').length;

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Demolition Management' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Demolition Management</h1>
          <p class="page-subtitle">
            Formal structural recommendation, administrative approval, demolition execution &amp; handover to reconstruction
          </p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-demolition">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Recommend Building for Demolition
        </button>
      </div>

      <div class="notice-box warning">
        <strong>Statutory Safeguard:</strong> Demolition never executes automatically. Each proposal requires a documented engineering structural assessment and authorized administrative approval before demolition work can begin.
      </div>

      <div class="summary-grid">
        <div class="summary-card accent-red">
          <div>
            <div class="summary-label">Approval Pending</div>
            <div class="summary-value">${pendingCount}</div>
          </div>
          <div class="summary-icon"><i data-lucide="clock" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-gold">
          <div>
            <div class="summary-label">Approved for Demolition</div>
            <div class="summary-value">${approvedCount}</div>
          </div>
          <div class="summary-icon"><i data-lucide="check-circle" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-green">
          <div>
            <div class="summary-label">Demolished &amp; Cleared</div>
            <div class="summary-value">${demolishedCount}</div>
          </div>
          <div class="summary-icon"><i data-lucide="hammer" style="width:19px;height:19px;"></i></div>
        </div>
      </div>

      <div class="filter-bar">
        <select class="form-control" id="dem-status-filter">
          <option value="All">All Demolition Statuses</option>
          ${['Approval Pending', 'Approved for Demolition', 'Rejected', 'Demolished'].map(
            (s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`
          ).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Demolition ID</th>
                <th>Building &amp; Taluk</th>
                <th>Assessment &amp; Justification</th>
                <th>Approval Authority</th>
                <th>Est. / Actual Cost</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">No demolition records found.</td></tr>'
                  : filtered
                      .map((d) => {
                        const b = buildings.find((x) => x.id === d.buildingId);
                        const hasRecon = (db.reconstructions || []).some((r) => r.originalBuildingId === d.buildingId);
                        return `
                          <tr>
                            <td>
                              <strong>${escapeHTML(d.id)}</strong>
                              <div style="font-size:11px;color:var(--text-muted);">Ref: ${escapeHTML(d.structuralAssessmentRef || '—')}</div>
                            </td>
                            <td>
                              <a href="#b" class="dem-view-bldg" data-id="${escapeHTML(d.buildingId)}"><strong>${escapeHTML(b?.name || d.buildingId)}</strong></a>
                              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(d.buildingId)} &bull; ${escapeHTML(b?.taluk || '')} Taluk</div>
                            </td>
                            <td style="max-width:260px;font-size:12px;">
                              <div><strong>Assessment:</strong> ${escapeHTML(d.engineerAssessment)}</div>
                              <div style="color:var(--text-secondary);margin-top:2px;"><strong>Justification:</strong> ${escapeHTML(d.justification)}</div>
                            </td>
                            <td style="font-size:12px;">
                              <div>${escapeHTML(d.approvalAuthority || 'Pending')}</div>
                              <div style="color:var(--text-muted);">${d.approvalDate ? formatDisplayDate(d.approvalDate) : 'Not approved yet'}</div>
                            </td>
                            <td style="font-size:12.5px;">
                              <div>Est: ${formatINR(d.estimatedCost)}</div>
                              <div>Act: ${d.actualCost ? formatINR(d.actualCost) : '—'}</div>
                            </td>
                            <td>${renderBadge(d.approvalStatus)}</td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                ${
                                  d.approvalStatus === 'Approval Pending'
                                    ? `<button type="button" class="btn btn-success btn-sm dem-approve-btn" data-id="${escapeHTML(d.id)}">Review / Approve</button>`
                                    : ''
                                }
                                ${
                                  d.approvalStatus === 'Approved for Demolition'
                                    ? `<button type="button" class="btn btn-primary btn-sm dem-exec-btn" data-id="${escapeHTML(d.id)}">Record Demolition</button>`
                                    : ''
                                }
                                ${
                                  ['Approved for Demolition', 'Demolished'].includes(d.approvalStatus) && !hasRecon
                                    ? `<button type="button" class="btn btn-secondary btn-sm dem-recon-btn" data-id="${escapeHTML(d.id)}">+ Reconstruction</button>`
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
    bindBreadcrumbEvents(container, navigate);

    document.getElementById('dem-status-filter')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('.dem-view-bldg').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        onViewBuilding(a.getAttribute('data-id'), 'demolition');
      });
    });

    document.getElementById('btn-new-demolition')?.addEventListener('click', () => {
      const eligible = buildings.filter((b) => !['Demolished', 'Reconstruction In Progress'].includes(b.lifecycleStage));
      openModal({
        title: 'Recommend Building for Demolition',
        large: true,
        bodyHTML: `
          <form id="dem-create-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Select Building <span class="req">*</span></label>
                <select class="form-control" id="dm-bldg">
                  ${eligible.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Supporting Structural Inspection <span class="req">*</span></label>
                <select class="form-control" id="dm-insp">
                  ${inspections.map((i) => `<option value="${escapeHTML(i.id)}">${escapeHTML(i.id)} (${escapeHTML(i.structuralCondition)})</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Estimated Demolition Cost (₹) <span class="req">*</span></label>
                <input type="number" class="form-control" id="dm-cost" value="450000" min="1" required />
              </div>
              <div class="form-group">
                <label class="form-label">Supporting Report Reference</label>
                <input type="text" class="form-control" id="dm-rep" placeholder="e.g., Structural_Audit_2026.pdf" required />
              </div>
              <div class="form-group full-width">
                <label class="form-label">Engineer's Structural Assessment <span class="req">*</span></label>
                <textarea rows="2" class="form-control" id="dm-assess" required></textarea>
              </div>
              <div class="form-group full-width">
                <label class="form-label">Demolition Justification <span class="req">*</span></label>
                <textarea rows="2" class="form-control" id="dm-just" required></textarea>
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Submit Demolition Recommendation</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('dem-create-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const bId = document.getElementById('dm-bldg').value;
            const b = db.buildings.find((x) => x.id === bId);
            const rec = {
              id: generateNextId('DEM', db.demolitions || []),
              buildingId: bId,
              structuralAssessmentRef: document.getElementById('dm-insp').value,
              engineerAssessment: document.getElementById('dm-assess').value.trim(),
              justification: document.getElementById('dm-just').value.trim(),
              supportingReport: document.getElementById('dm-rep').value.trim(),
              photoName: '',
              photoData: '',
              approvalStatus: 'Approval Pending',
              approvalAuthority: 'District Collector & Chief Engineer (Buildings), PWD',
              approvalDate: '',
              contractorId: '',
              contractorName: '',
              estimatedCost: Number(document.getElementById('dm-cost').value),
              actualCost: 0,
              startDate: '',
              completionDate: '',
              completionReport: ''
            };
            db.demolitions = db.demolitions || [];
            db.demolitions.unshift(rec);
            if (b) {
              b.lifecycleStage = 'Demolition Approval Pending';
              b.demolitionStatus = 'Approval Pending';
            }
            logActivity(db, user.name, `Submitted demolition recommendation ${rec.id}`, bId);
            saveDB(db);
            close();
            showToast(`Demolition proposal ${rec.id} submitted for approval.`, 'success');
            draw();
          });
        }
      });
    });

    // Administrative Approval Modal
    container.querySelectorAll('.dem-approve-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = db.demolitions.find((x) => x.id === btn.getAttribute('data-id'));
        if (!d) return;
        const b = db.buildings.find((x) => x.id === d.buildingId);
        openModal({
          title: `Administrative Demolition Approval — ${d.id}`,
          bodyHTML: `
            <form id="dem-app-form">
              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label">Decision <span class="req">*</span></label>
                <select class="form-control" id="da-status">
                  <option value="Approved for Demolition">Approve Demolition</option>
                  <option value="Rejected">Reject Demolition Proposal</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label">Approval Authority <span class="req">*</span></label>
                <input type="text" class="form-control" id="da-auth" value="${escapeHTML(d.approvalAuthority)}" required />
              </div>
              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label">Approval Date <span class="req">*</span></label>
                <input type="date" class="form-control" id="da-date" value="${getTodayISO()}" required />
              </div>
              <div class="form-group" style="margin-bottom:14px;">
                <label class="form-label">Assign Demolition Contractor</label>
                <select class="form-control" id="da-ctr">
                  ${db.contractors.map((c) => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.companyName)}</option>`).join('')}
                </select>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">Record Administrative Decision</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('dem-app-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              const decision = document.getElementById('da-status').value;
              const ctr = db.contractors.find((c) => c.id === document.getElementById('da-ctr').value);
              d.approvalStatus = decision;
              d.approvalAuthority = document.getElementById('da-auth').value.trim();
              d.approvalDate = document.getElementById('da-date').value;
              if (decision === 'Approved for Demolition') {
                d.contractorId = ctr?.id || '';
                d.contractorName = ctr?.companyName || '';
                if (b) {
                  b.lifecycleStage = 'Demolition Recommended';
                  b.demolitionStatus = 'Approved for Demolition';
                }
              } else if (b) {
                b.lifecycleStage = 'End-of-Life Review';
                b.demolitionStatus = 'Rejected';
              }
              logActivity(db, user.name, `${decision}: ${d.id}`, d.buildingId);
              saveDB(db);
              close();
              showToast(`Demolition decision recorded (${decision}).`, 'success');
              draw();
            });
          }
        });
      });
    });

    // Record Demolition Execution & Completion
    container.querySelectorAll('.dem-exec-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = db.demolitions.find((x) => x.id === btn.getAttribute('data-id'));
        if (!d) return;
        const b = db.buildings.find((x) => x.id === d.buildingId);
        openModal({
          title: `Record Demolition Completion — ${d.id}`,
          bodyHTML: `
            <form id="dem-exec-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Demolition Start Date <span class="req">*</span></label>
                  <input type="date" class="form-control" id="dx-start" value="${getTodayISO()}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Demolition Completion Date <span class="req">*</span></label>
                  <input type="date" class="form-control" id="dx-end" value="${getTodayISO()}" required />
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Actual Demolition Cost (₹) <span class="req">*</span></label>
                  <input type="number" class="form-control" id="dx-cost" value="${d.estimatedCost || 380000}" min="0" required />
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Demolition Completion Report <span class="req">*</span></label>
                  <textarea rows="3" class="form-control" id="dx-rep" placeholder="Site cleared, debris disposed, salvage materials accounted..." required></textarea>
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-danger">Confirm Site Demolished</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            document.getElementById('dem-exec-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              d.startDate = document.getElementById('dx-start').value;
              d.completionDate = document.getElementById('dx-end').value;
              d.actualCost = Number(document.getElementById('dx-cost').value);
              d.completionReport = document.getElementById('dx-rep').value.trim();
              d.approvalStatus = 'Demolished';
              if (b) {
                b.lifecycleStage = 'Demolished';
                b.demolitionStatus = 'Demolished';
              }
              logActivity(db, user.name, `Completed demolition ${d.id}`, d.buildingId);
              saveDB(db);
              close();
              showToast(`${d.buildingId} marked Demolished. You may now initiate Reconstruction.`, 'success');
              draw();
            });
          }
        });
      });
    });

    // Launch Linked Reconstruction Project
    container.querySelectorAll('.dem-recon-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = db.demolitions.find((x) => x.id === btn.getAttribute('data-id'));
        if (!d) return;
        const b = db.buildings.find((x) => x.id === d.buildingId);
        const newRec = {
          id: generateNextId('REC', db.reconstructions || []),
          originalBuildingId: d.buildingId,
          demolitionId: d.id,
          department: b?.department || 'Public Works Department (PWD)',
          siteLocation: `${b?.village || ''}, ${b?.taluk || ''} Taluk, ${dist.name} District`,
          taluk: b?.taluk || 'Chengalpattu',
          village: b?.village || '',
          proposedBuildingType: b?.category || 'School',
          proposedFloors: (b?.floors || 2) + 1,
          proposedAreaSqFt: Math.round((b?.areaSqFt || 18000) * 1.2),
          estimatedCost: 22000000,
          approvedBudget: 21500000,
          contractorId: db.contractors[0]?.id || '',
          contractorName: db.contractors[0]?.companyName || 'PWD Empaneled Contractor',
          tenderStatus: 'Estimate Prepared',
          startDate: getTodayISO(),
          expectedCompletionDate: '2027-10-31',
          actualCompletionDate: '',
          progress: 0,
          inspectionHistory: [{ date: getTodayISO(), note: `Reconstruction project initiated from ${d.id}.` }],
          photoName: '',
          photoData: '',
          completionCertificate: '',
          registeredNewBuildingId: ''
        };
        db.reconstructions = db.reconstructions || [];
        db.reconstructions.unshift(newRec);
        if (b) {
          b.lifecycleStage = 'Reconstruction In Progress';
          b.reconstructionStatus = 'In Progress';
        }
        logActivity(db, user.name, `Created linked reconstruction ${newRec.id}`, d.buildingId);
        saveDB(db);
        showToast(`Reconstruction project ${newRec.id} created.`, 'success');
        navigate('reconstruction');
      });
    });
  };

  draw();
}
