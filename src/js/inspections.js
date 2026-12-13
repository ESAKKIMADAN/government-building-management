import {
  getActiveDistrict,
  INSPECTION_RECOMMENDATIONS,
  STRUCTURAL_CONDITIONS
} from './config.js';
import {
  formatDisplayDate,
  generateNextId,
  getDistrictBuildings,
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

const INSPECTION_TYPES = [
  'Routine Structural',
  'Post-Monsoon Assessment',
  'Special End-of-Life Audit',
  'Complaint Verification'
];

export function renderInspections(container, db, user, navigate) {
  const dist = getActiveDistrict();
  let condFilter = 'All';
  let bldgFilter = 'All';

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const inspections = getDistrictInspections(db);

    const filtered = inspections.filter((i) => {
      if (condFilter !== 'All' && i.structuralCondition !== condFilter) return false;
      if (bldgFilter !== 'All' && i.buildingId !== bldgFilter) return false;
      return true;
    });

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Structural Inspections' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Structural Inspection Records</h1>
          <p class="page-subtitle">
            Detailed engineering assessment of foundation, beams/columns, roof, cracks, corrosion &amp; recommended actions
          </p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-inspection">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Record Structural Inspection
        </button>
      </div>

      <div class="filter-bar">
        <select class="form-control" id="insp-bldg-filter">
          <option value="All">All Buildings in ${escapeHTML(dist.name)}</option>
          ${buildings.map((b) => `<option value="${escapeHTML(b.id)}" ${bldgFilter === b.id ? 'selected' : ''}>${escapeHTML(b.id)} — ${escapeHTML(b.name)}</option>`).join('')}
        </select>
        <select class="form-control" id="insp-cond-filter">
          <option value="All">All Structural Conditions</option>
          ${STRUCTURAL_CONDITIONS.map((c) => `<option value="${escapeHTML(c)}" ${condFilter === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Inspection ID</th>
                <th>Building &amp; Type</th>
                <th>Date / Next Due</th>
                <th>Structural Condition</th>
                <th>Component Findings</th>
                <th>Recommended Action</th>
                <th>Approval</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--text-muted);">No structural inspection records found.</td></tr>'
                  : filtered
                      .map((ins) => {
                        const b = buildings.find((x) => x.id === ins.buildingId);
                        return `
                          <tr>
                            <td>
                              <strong>${escapeHTML(ins.id)}</strong>
                              <div style="font-size:11px;color:var(--text-muted);">${escapeHTML(ins.inspectorName)}</div>
                            </td>
                            <td>
                              <strong>${escapeHTML(b?.name || ins.buildingId)}</strong>
                              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(ins.inspectionType || 'Routine Structural')} &bull; ${escapeHTML(b?.taluk || '')}</div>
                            </td>
                            <td style="white-space:nowrap;font-size:12px;">
                              <div>${formatDisplayDate(ins.inspectionDate)}</div>
                              <div style="color:var(--text-muted);">Next: ${formatDisplayDate(ins.nextInspectionDate)}</div>
                            </td>
                            <td>${renderBadge(ins.structuralCondition)}</td>
                            <td style="max-width:290px;font-size:12px;">
                              <div><strong>Foundation:</strong> ${escapeHTML(ins.foundationCondition || '—')}</div>
                              <div><strong>Col/Beam:</strong> ${escapeHTML(ins.columnBeamCondition || '—')}</div>
                              <div><strong>Roof:</strong> ${escapeHTML(ins.roofCondition || '—')}</div>
                              <div style="color:var(--text-secondary);margin-top:2px;">${escapeHTML(ins.observations)}</div>
                            </td>
                            <td style="font-size:12.5px;"><strong>${escapeHTML(ins.recommendedAction)}</strong></td>
                            <td>${renderBadge(ins.approvalStatus || 'Pending Review')}</td>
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

    document.getElementById('insp-bldg-filter')?.addEventListener('change', (e) => {
      bldgFilter = e.target.value;
      draw();
    });
    document.getElementById('insp-cond-filter')?.addEventListener('change', (e) => {
      condFilter = e.target.value;
      draw();
    });

    document.getElementById('btn-add-inspection')?.addEventListener('click', () => {
      let uploadedPhotoData = '';
      let uploadedPhotoName = '';

      openModal({
        title: `Record Structural Inspection (${dist.name} District)`,
        large: true,
        bodyHTML: `
          <form id="insp-create-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Building <span class="req">*</span></label>
                <select class="form-control" id="in-bldg">
                  ${buildings.map((b) => `<option value="${escapeHTML(b.id)}">${escapeHTML(b.id)} — ${escapeHTML(b.name)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Inspection Type <span class="req">*</span></label>
                <select class="form-control" id="in-type">
                  ${INSPECTION_TYPES.map((t) => `<option value="${escapeHTML(t)}">${escapeHTML(t)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Inspection Date <span class="req">*</span></label>
                <input type="date" class="form-control" id="in-date" value="${getTodayISO()}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Inspector Name <span class="req">*</span></label>
                <input type="text" class="form-control" id="in-name" value="${escapeHTML(user.name)}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Overall Structural Condition <span class="req">*</span></label>
                <select class="form-control" id="in-cond">
                  ${STRUCTURAL_CONDITIONS.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Recommended Action (Requires Approval) <span class="req">*</span></label>
                <select class="form-control" id="in-act">
                  ${INSPECTION_RECOMMENDATIONS.map((r) => `<option value="${escapeHTML(r)}">${escapeHTML(r)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Foundation Condition <span class="req">*</span></label>
                <input type="text" class="form-control" id="in-found" value="Stable — no differential settlement" required />
              </div>
              <div class="form-group">
                <label class="form-label">Column &amp; Beam Condition <span class="req">*</span></label>
                <input type="text" class="form-control" id="in-col" value="Satisfactory RCC frame" required />
              </div>
              <div class="form-group">
                <label class="form-label">Roof Condition <span class="req">*</span></label>
                <input type="text" class="form-control" id="in-roof" value="Minor weathering on parapet" required />
              </div>
              <div class="form-group">
                <label class="form-label">Next Inspection Date <span class="req">*</span></label>
                <input type="date" class="form-control" id="in-next" value="2027-06-30" required />
              </div>
              <div class="form-group">
                <label class="form-label">Wall Cracks &amp; Water Leakage</label>
                <input type="text" class="form-control" id="in-wall" value="Hairline plaster cracks only" />
              </div>
              <div class="form-group">
                <label class="form-label">Corrosion / Visible Deterioration</label>
                <input type="text" class="form-control" id="in-corr" value="None observed" />
              </div>
              <div class="form-group">
                <label class="form-label">Supporting Report Reference</label>
                <input type="text" class="form-control" id="in-rep" placeholder="e.g., Structural_Report_2026.pdf" />
              </div>
              <div class="form-group">
                <label class="form-label">Inspection Photograph</label>
                <input type="file" accept="image/*" class="form-control" id="in-photo" />
              </div>
              <div class="form-group full-width">
                <label class="form-label">Engineer Observations <span class="req">*</span></label>
                <textarea rows="2" class="form-control" id="in-obs" required></textarea>
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Save Structural Inspection</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('in-photo')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            uploadedPhotoName = file.name;
            const reader = new FileReader();
            reader.onload = () => {
              uploadedPhotoData = reader.result;
            };
            reader.readAsDataURL(file);
          });

          document.getElementById('insp-create-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const bId = document.getElementById('in-bldg').value;
            const cond = document.getElementById('in-cond').value;
            const recAction = document.getElementById('in-act').value;
            const rec = {
              id: generateNextId('INSP', db.inspections),
              buildingId: bId,
              inspectionDate: document.getElementById('in-date').value,
              inspectionType: document.getElementById('in-type').value,
              inspectorName: document.getElementById('in-name').value.trim(),
              structuralCondition: cond,
              foundationCondition: document.getElementById('in-found').value.trim(),
              columnBeamCondition: document.getElementById('in-col').value.trim(),
              roofCondition: document.getElementById('in-roof').value.trim(),
              wallCracksLeakage: document.getElementById('in-wall').value.trim(),
              corrosionDeterioration: document.getElementById('in-corr').value.trim(),
              observations: document.getElementById('in-obs').value.trim(),
              recommendedAction: recAction,
              approvalStatus: 'Pending Review',
              nextInspectionDate: document.getElementById('in-next').value,
              supportingReportName: document.getElementById('in-rep').value.trim(),
              photoName: uploadedPhotoName,
              photoData: uploadedPhotoData
            };
            db.inspections.unshift(rec);

            const b = db.buildings.find((x) => x.id === bId);
            if (b) {
              b.structuralCondition = cond;
              b.lastStructuralInspectionDate = rec.inspectionDate;
              b.nextStructuralInspectionDate = rec.nextInspectionDate;
            }
            logActivity(db, user.name, `Recorded structural inspection ${rec.id} (${recAction})`, bId);
            saveDB(db);
            close();
            showToast(`Structural inspection ${rec.id} logged and queued for approval.`, 'success');
            draw();
          });
        }
      });
    });
  };

  draw();
}
