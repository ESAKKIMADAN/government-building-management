import { DEFAULT_SERVICE_LIFE_BY_CATEGORY, getActiveDistrict } from './config.js';
import {
  BUILDING_CATEGORIES,
  calculateEndOfLifeDate,
  formatDisplayDate,
  formatINR,
  generateBuildingId,
  generateNextId,
  getDistrictBuildings,
  getDistrictDemolitions,
  getDistrictReconstructions,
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

export function renderReconstructionPage(container, db, user, navigate, onViewBuilding) {
  const dist = getActiveDistrict();

  const draw = () => {
    const buildings = getDistrictBuildings(db);
    const reconstructions = getDistrictReconstructions(db);
    const demolitions = getDistrictDemolitions(db);

    const ongoingCount = reconstructions.filter((r) => r.tenderStatus !== 'Completed').length;
    const completedCount = reconstructions.filter((r) => r.tenderStatus === 'Completed').length;
    const totalBudget = reconstructions.reduce((s, r) => s + (r.approvedBudget || 0), 0);

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Reconstruction Projects' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Reconstruction Projects</h1>
          <p class="page-subtitle">
            Manage linked reconstruction of demolished assets and register completed structures as new lifecycle records
          </p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-recon">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> New Reconstruction Project
        </button>
      </div>

      <div class="summary-grid">
        <div class="summary-card accent-blue">
          <div>
            <div class="summary-label">Ongoing Reconstruction</div>
            <div class="summary-value">${ongoingCount}</div>
          </div>
          <div class="summary-icon"><i data-lucide="hard-hat" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-green">
          <div>
            <div class="summary-label">Completed Projects</div>
            <div class="summary-value">${completedCount}</div>
          </div>
          <div class="summary-icon"><i data-lucide="check-circle-2" style="width:19px;height:19px;"></i></div>
        </div>
        <div class="summary-card accent-gold">
          <div>
            <div class="summary-label">Total Approved Budget</div>
            <div class="summary-value">${formatINR(totalBudget)}</div>
          </div>
          <div class="summary-icon"><i data-lucide="indian-rupee" style="width:19px;height:19px;"></i></div>
        </div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Project ID</th>
                <th>Original Asset &amp; Location</th>
                <th>Proposed Structure</th>
                <th>Contractor</th>
                <th>Approved Budget</th>
                <th>Progress</th>
                <th>Tender / Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                reconstructions.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No reconstruction projects recorded.</td></tr>'
                  : reconstructions
                      .map((r) => {
                        const orig = buildings.find((x) => x.id === r.originalBuildingId);
                        return `
                          <tr>
                            <td>
                              <strong>${escapeHTML(r.id)}</strong>
                              <div style="font-size:11px;color:var(--text-muted);">Demolition: ${escapeHTML(r.demolitionId || '—')}</div>
                            </td>
                            <td>
                              <a href="#b" class="rec-orig-link" data-id="${escapeHTML(r.originalBuildingId)}"><strong>${escapeHTML(r.originalBuildingId)}</strong></a>
                              <div style="font-size:12px;">${escapeHTML(orig?.name || '')}</div>
                              <div style="font-size:11px;color:var(--text-muted);">${escapeHTML(r.siteLocation)}</div>
                            </td>
                            <td style="font-size:12.5px;">
                              <strong>${escapeHTML(r.proposedBuildingType)}</strong> (${r.proposedFloors} Floors)
                              <div style="font-size:11.5px;color:var(--text-muted);">${Number(r.proposedAreaSqFt).toLocaleString('en-IN')} sq.ft</div>
                            </td>
                            <td style="font-size:12.5px;">
                              <div>${escapeHTML(r.contractorName)}</div>
                              <div style="font-size:11px;color:var(--text-muted);">Expected: ${formatDisplayDate(r.expectedCompletionDate)}</div>
                            </td>
                            <td>${formatINR(r.approvedBudget)}</td>
                            <td style="min-width:120px;">
                              <div style="display:flex;align-items:center;gap:8px;">
                                <div class="progress-track">
                                  <div class="progress-fill ${r.progress >= 100 ? 'complete' : ''}" style="width:${r.progress}%;"></div>
                                </div>
                                <span style="font-size:12px;font-weight:700;">${r.progress}%</span>
                              </div>
                            </td>
                            <td>${renderBadge(r.tenderStatus)}</td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="btn btn-secondary btn-sm rec-upd-btn" data-id="${escapeHTML(r.id)}">Update</button>
                                ${
                                  r.tenderStatus === 'Completed' && !r.registeredNewBuildingId
                                    ? `<button type="button" class="btn btn-success btn-sm rec-reg-new-btn" data-id="${escapeHTML(r.id)}">Register New Building</button>`
                                    : r.registeredNewBuildingId
                                      ? `<button type="button" class="btn btn-secondary btn-sm rec-view-new-btn" data-id="${escapeHTML(r.registeredNewBuildingId)}">View ${escapeHTML(r.registeredNewBuildingId)}</button>`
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

    container.querySelectorAll('.rec-orig-link').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        onViewBuilding(el.getAttribute('data-id'), 'reconstruction');
      });
    });

    container.querySelectorAll('.rec-view-new-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        onViewBuilding(btn.getAttribute('data-id'), 'overview');
      });
    });

    document.getElementById('btn-new-recon')?.addEventListener('click', () => {
      const eligibleDem = demolitions.filter((d) => ['Approved for Demolition', 'Demolished'].includes(d.approvalStatus));
      const sourceList = eligibleDem.length ? eligibleDem : demolitions;
      openModal({
        title: `Create Linked Reconstruction Project (${dist.name})`,
        large: true,
        bodyHTML: `
          <form id="rec-create-form">
            <div class="form-grid">
              <div class="form-group">
                <label class="form-label">Linked Demolition / Building <span class="req">*</span></label>
                <select class="form-control" id="rc-dem">
                  ${sourceList
                    .map((d) => {
                      const b = buildings.find((x) => x.id === d.buildingId);
                      return `<option value="${escapeHTML(d.id)}">${escapeHTML(d.id)} — ${escapeHTML(b?.name || d.buildingId)}</option>`;
                    })
                    .join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Proposed Building Type <span class="req">*</span></label>
                <select class="form-control" id="rc-type">
                  ${BUILDING_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Proposed Floors <span class="req">*</span></label>
                <input type="number" class="form-control" id="rc-floors" min="1" value="3" required />
              </div>
              <div class="form-group">
                <label class="form-label">Proposed Area (sq.ft) <span class="req">*</span></label>
                <input type="number" class="form-control" id="rc-area" min="500" value="25000" required />
              </div>
              <div class="form-group">
                <label class="form-label">Estimated Cost (₹) <span class="req">*</span></label>
                <input type="number" class="form-control" id="rc-est" min="1" value="25000000" required />
              </div>
              <div class="form-group">
                <label class="form-label">Approved Budget (₹) <span class="req">*</span></label>
                <input type="number" class="form-control" id="rc-bud" min="1" value="24000000" required />
              </div>
              <div class="form-group">
                <label class="form-label">Contractor <span class="req">*</span></label>
                <select class="form-control" id="rc-ctr">
                  ${db.contractors.map((c) => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.companyName)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Expected Completion Date <span class="req">*</span></label>
                <input type="date" class="form-control" id="rc-exp" value="2027-12-31" required />
              </div>
            </div>
            <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
              <button type="submit" class="btn btn-primary">Create Reconstruction Project</button>
            </div>
          </form>
        `,
        onMount: (close) => {
          document.getElementById('rec-create-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const dem = demolitions.find((d) => d.id === document.getElementById('rc-dem').value);
            const orig = buildings.find((b) => b.id === dem?.buildingId) || buildings[0];
            const ctr = db.contractors.find((c) => c.id === document.getElementById('rc-ctr').value);
            const rec = {
              id: generateNextId('REC', db.reconstructions || []),
              originalBuildingId: orig.id,
              demolitionId: dem?.id || '',
              department: orig.department,
              siteLocation: `${orig.village || ''}, ${orig.taluk} Taluk, ${dist.name} District`,
              taluk: orig.taluk,
              village: orig.village || '',
              proposedBuildingType: document.getElementById('rc-type').value,
              proposedFloors: Number(document.getElementById('rc-floors').value),
              proposedAreaSqFt: Number(document.getElementById('rc-area').value),
              estimatedCost: Number(document.getElementById('rc-est').value),
              approvedBudget: Number(document.getElementById('rc-bud').value),
              contractorId: ctr?.id || '',
              contractorName: ctr?.companyName || '',
              tenderStatus: 'Work Awarded',
              startDate: getTodayISO(),
              expectedCompletionDate: document.getElementById('rc-exp').value,
              actualCompletionDate: '',
              progress: 0,
              inspectionHistory: [{ date: getTodayISO(), note: 'Reconstruction project initialized.' }],
              photoName: '',
              photoData: '',
              completionCertificate: '',
              registeredNewBuildingId: ''
            };
            db.reconstructions = db.reconstructions || [];
            db.reconstructions.unshift(rec);
            orig.lifecycleStage = 'Reconstruction In Progress';
            orig.reconstructionStatus = 'In Progress';
            logActivity(db, user.name, `Created reconstruction project ${rec.id}`, orig.id);
            saveDB(db);
            close();
            showToast(`Reconstruction project ${rec.id} created.`, 'success');
            draw();
          });
        }
      });
    });

    // Update Reconstruction Progress
    container.querySelectorAll('.rec-upd-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = db.reconstructions.find((x) => x.id === btn.getAttribute('data-id'));
        if (!r) return;
        openModal({
          title: `Update Reconstruction Progress — ${r.id}`,
          large: true,
          bodyHTML: `
            <form id="rec-upd-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">Tender / Execution Status</label>
                  <select class="form-control" id="ru-stat">
                    ${['Estimate Prepared', 'Tender Floated', 'Work Awarded', 'In Progress', 'Completed'].map(
                      (st) => `<option value="${st}" ${r.tenderStatus === st ? 'selected' : ''}>${st}</option>`
                    ).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Work Progress (<span id="ru-pct-lbl">${r.progress}</span>%)</label>
                  <input type="range" min="0" max="100" step="5" id="ru-pct" value="${r.progress}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Actual Completion Date (if Completed)</label>
                  <input type="date" class="form-control" id="ru-end" value="${r.actualCompletionDate || ''}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Completion Certificate Ref</label>
                  <input type="text" class="form-control" id="ru-cert" value="${escapeHTML(r.completionCertificate || '')}" placeholder="e.g., PWD_CC_2026_001.pdf" />
                </div>
                <div class="form-group full-width">
                  <label class="form-label">Site Inspection Log Entry <span class="req">*</span></label>
                  <textarea rows="2" class="form-control" id="ru-note" placeholder="Stage inspection observations..." required></textarea>
                </div>
              </div>
              <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
                <button type="submit" class="btn btn-primary">Save Progress</button>
              </div>
            </form>
          `,
          onMount: (close) => {
            const slider = document.getElementById('ru-pct');
            const lbl = document.getElementById('ru-pct-lbl');
            const stSel = document.getElementById('ru-stat');
            slider?.addEventListener('input', () => {
              lbl.textContent = slider.value;
              if (Number(slider.value) === 100) {
                stSel.value = 'Completed';
                if (!document.getElementById('ru-end').value) {
                  document.getElementById('ru-end').value = getTodayISO();
                }
              } else if (Number(slider.value) > 0) {
                stSel.value = 'In Progress';
              }
            });

            document.getElementById('rec-upd-form')?.addEventListener('submit', (e) => {
              e.preventDefault();
              r.tenderStatus = stSel.value;
              r.progress = Number(slider.value);
              r.actualCompletionDate = document.getElementById('ru-end').value;
              r.completionCertificate = document.getElementById('ru-cert').value.trim();
              r.inspectionHistory = r.inspectionHistory || [];
              r.inspectionHistory.unshift({
                date: getTodayISO(),
                note: document.getElementById('ru-note').value.trim()
              });

              const orig = db.buildings.find((b) => b.id === r.originalBuildingId);
              if (orig && r.tenderStatus === 'Completed') {
                orig.lifecycleStage = 'Reconstruction Completed';
                orig.reconstructionStatus = 'Completed';
              }
              logActivity(db, user.name, `Updated reconstruction ${r.id} (${r.progress}%)`, r.originalBuildingId);
              saveDB(db);
              close();
              showToast(`Reconstruction ${r.id} updated.`, 'success');
              draw();
            });
          }
        });
      });
    });

    // Register Completed Reconstructed Building as New Lifecycle Record
    container.querySelectorAll('.rec-reg-new-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = db.reconstructions.find((x) => x.id === btn.getAttribute('data-id'));
        if (!r) return;
        const orig = db.buildings.find((b) => b.id === r.originalBuildingId);
        const newId = generateBuildingId(r.proposedBuildingType, db.buildings);
        const today = r.actualCompletionDate || getTodayISO();
        const life = DEFAULT_SERVICE_LIFE_BY_CATEGORY[r.proposedBuildingType] || 50;

        const newBuilding = {
          id: newId,
          name: `${orig?.name.replace(/\(Demolished Site\)|Old Block/gi, '').trim() || r.proposedBuildingType} — Reconstructed Block (Sample)`,
          category: r.proposedBuildingType,
          district: dist.name,
          taluk: r.taluk || orig?.taluk || 'Chengalpattu',
          village: r.village || orig?.village || '',
          address: orig?.address || r.siteLocation,
          department: r.department,
          maintenanceAuthority: orig?.maintenanceAuthority || dist.divisionHeader,
          subdivision: orig?.subdivision || dist.subdivisions[0].name,
          constructionDate: today,
          yearOfConstruction: Number(today.slice(0, 4)),
          originalConstructionCost: r.approvedBudget,
          floors: r.proposedFloors,
          areaSqFt: r.proposedAreaSqFt,
          constructionAgency: r.contractorName,
          structuralSystem: 'RCC Framed Structure',
          expectedServiceLifeYears: life,
          estimatedEndOfLifeDate: calculateEndOfLifeDate(today, today.slice(0, 4), life),
          structuralCondition: 'Good',
          lastStructuralInspectionDate: today,
          nextStructuralInspectionDate: calculateEndOfLifeDate(today, today.slice(0, 4), 1),
          lifecycleStage: 'Newly Constructed',
          demolitionStatus: 'None',
          reconstructionStatus: 'Not Required',
          previousBuildingId: r.originalBuildingId,
          assignedEngineer: orig?.assignedEngineer || dist.subdivisions[0].engineerName,
          lat: orig?.lat || dist.center[0],
          lng: orig?.lng || dist.center[1],
          imageData: r.photoData || ''
        };

        db.buildings.unshift(newBuilding);
        r.registeredNewBuildingId = newId;
        if (orig) {
          orig.lifecycleStage = 'Reconstruction Completed';
          orig.reconstructionStatus = 'Completed';
        }
        logActivity(db, user.name, `Registered reconstructed building ${newId} (linked to ${r.originalBuildingId})`, newId);
        saveDB(db);
        showToast(`New building ${newId} registered with permanent link to ${r.originalBuildingId}.`, 'success');
        draw();
      });
    });
  };

  draw();
}
