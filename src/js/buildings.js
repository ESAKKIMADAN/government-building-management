import tnGovBuildingImg from '../assets/images/tn-gov-building.jpg';
import {
  DEFAULT_SERVICE_LIFE_BY_CATEGORY,
  getActiveDistrict,
  getEngineerForTaluk,
  getTalukCoordinates,
  getTalukList,
  getVillagesForTaluk,
  LIFECYCLE_STAGES,
  STRUCTURAL_CONDITIONS,
  STRUCTURAL_SYSTEMS
} from './config.js';
import {
  BUILDING_CATEGORIES,
  calculateBuildingAge,
  calculateEndOfLifeDate,
  calculateRemainingServiceLife,
  computeScheduleStatus,
  DEPARTMENTS,
  formatDisplayDate,
  formatINR,
  generateBuildingId,
  getBuildingStatus,
  getDistrictBuildings,
  getEndOfLifeWarningLevel,
  getTodayISO,
  logActivity,
  saveDB
} from './data.js';
import { openLifecycleUpdateModal, renderLifecycleTimelineHTML } from './lifecycle.js';
import {
  bindBreadcrumbEvents,
  escapeHTML,
  openModal,
  refreshIcons,
  renderBadge,
  renderBreadcrumbs,
  showToast
} from './ui.js';

export function renderBuildingRegistration(container, db, user, navigate) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const initialTaluk = taluks[0] || '';
  const initialVillages = getVillagesForTaluk(initialTaluk, dist);
  const initialSub = getEngineerForTaluk(initialTaluk, dist);
  const initialCoords = getTalukCoordinates(initialTaluk, dist);
  const defaultCat = BUILDING_CATEGORIES[0];
  const defaultLife = db.settings?.serviceLifeByCategory?.[defaultCat] ?? DEFAULT_SERVICE_LIFE_BY_CATEGORY[defaultCat] ?? 50;
  const defaultConstrDate = '2010-06-15';
  const defaultEolDate = calculateEndOfLifeDate(defaultConstrDate, 2010, defaultLife);
  const defaultId = generateBuildingId(defaultCat, db.buildings);

  container.innerHTML = `
    ${renderBreadcrumbs([
      { label: 'Dashboard', route: 'dashboard' },
      { label: 'District Buildings', route: 'buildings' },
      { label: 'Building Registration' }
    ])}

    <div class="page-header">
      <div>
        <h1 class="page-title">Building Registration — ${escapeHTML(dist.name)} District</h1>
        <p class="page-subtitle">Register a government building with administrative jurisdiction &amp; lifecycle parameters</p>
      </div>
      <button type="button" class="btn btn-secondary" id="back-to-buildings-btn">
        <i data-lucide="arrow-left" style="width:16px;height:16px;"></i> All Buildings
      </button>
    </div>

    <form class="card" id="building-register-form">
      <div class="card-header">
        <h3 class="card-title">Government Building &amp; Lifecycle Registration Form</h3>
        <span class="card-subtitle">Automatically bound to <strong>${escapeHTML(dist.name)} District, ${escapeHTML(dist.state)}</strong></span>
      </div>
      <div class="card-body">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Building ID (Auto-Generated)</label>
            <input type="text" class="form-control" id="reg-bldg-id" value="${escapeHTML(defaultId)}" readonly />
          </div>

          <div class="form-group">
            <label class="form-label">District (Configured Scope)</label>
            <input type="text" class="form-control" id="reg-bldg-district" value="${escapeHTML(dist.name)}" readonly />
          </div>

          <div class="form-group">
            <label class="form-label">Building Name <span class="req">*</span></label>
            <input type="text" class="form-control" id="reg-bldg-name" placeholder="e.g., Govt Higher Secondary School, Tambaram" required />
          </div>

          <div class="form-group">
            <label class="form-label">Building Category <span class="req">*</span></label>
            <select class="form-control" id="reg-bldg-category">
              ${BUILDING_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Taluk (${escapeHTML(dist.name)}) <span class="req">*</span></label>
            <select class="form-control" id="reg-bldg-taluk" required>
              ${taluks.map((t) => `<option value="${escapeHTML(t)}">${escapeHTML(t)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Town / Village <span class="req">*</span></label>
            <select class="form-control" id="reg-bldg-village" required>
              ${initialVillages.map((v) => `<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Owning / User Department <span class="req">*</span></label>
            <select class="form-control" id="reg-bldg-dept">
              ${DEPARTMENTS.map((dep) => `<option value="${escapeHTML(dep)}">${escapeHTML(dep)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Responsible Maintenance Authority <span class="req">*</span></label>
            <input type="text" class="form-control" id="reg-bldg-authority" value="${escapeHTML(initialSub.name)}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Assigned Engineer <span class="req">*</span></label>
            <input type="text" class="form-control" id="reg-bldg-engineer" value="${escapeHTML(initialSub.engineerName)}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Construction Agency / Contractor</label>
            <input type="text" class="form-control" id="reg-bldg-agency" value="TN PWD Buildings Wing" required />
          </div>

          <div class="form-group">
            <label class="form-label">Construction Date <span class="req">*</span></label>
            <input type="date" class="form-control" id="reg-bldg-cdate" value="${defaultConstrDate}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Original Construction Cost (₹)</label>
            <input type="number" min="0" class="form-control" id="reg-bldg-cost" value="14500000" required />
          </div>

          <div class="form-group">
            <label class="form-label">Structural System</label>
            <select class="form-control" id="reg-bldg-system">
              ${STRUCTURAL_SYSTEMS.map((s) => `<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Expected Service Life (Years — Planning Indicator)</label>
            <input type="number" min="10" max="150" class="form-control" id="reg-bldg-life" value="${defaultLife}" required />
          </div>

          <div class="form-group">
            <label class="form-label">Estimated End-of-Service-Life Date (Auto)</label>
            <input type="date" class="form-control" id="reg-bldg-eol" value="${defaultEolDate}" readonly />
          </div>

          <div class="form-group">
            <label class="form-label">Initial Structural Condition</label>
            <select class="form-control" id="reg-bldg-cond">
              ${STRUCTURAL_CONDITIONS.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Floors / Area (sq.ft) <span class="req">*</span></label>
            <div style="display:flex;gap:8px;">
              <input type="number" min="1" max="30" class="form-control" id="reg-bldg-floors" value="2" required />
              <input type="number" min="200" class="form-control" id="reg-bldg-area" value="18000" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Sample Coordinates (Lat, Lng)</label>
            <div style="display:flex;gap:8px;">
              <input type="number" step="0.0001" class="form-control" id="reg-bldg-lat" value="${initialCoords[0]}" />
              <input type="number" step="0.0001" class="form-control" id="reg-bldg-lng" value="${initialCoords[1]}" />
            </div>
          </div>

          <div class="form-group full-width">
            <label class="form-label">Full Address <span class="req">*</span></label>
            <textarea rows="2" class="form-control" id="reg-bldg-address" placeholder="Street, locality, pincode..." required></textarea>
          </div>

          <div class="form-group full-width">
            <label class="form-label">Building Photograph</label>
            <input type="file" accept="image/*" class="form-control" id="reg-bldg-image" />
            <div id="reg-image-preview" style="margin-top:6px;"></div>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" id="cancel-reg-btn">Cancel</button>
        <button type="submit" class="btn btn-primary">
          <i data-lucide="save" style="width:16px;height:16px;"></i> Register Building
        </button>
      </div>
    </form>
  `;

  refreshIcons();
  bindBreadcrumbEvents(container, navigate);

  let uploadedImageData = '';

  const recalcEOL = () => {
    const cdate = document.getElementById('reg-bldg-cdate').value;
    const life = document.getElementById('reg-bldg-life').value;
    const yr = cdate ? Number(cdate.slice(0, 4)) : 2010;
    document.getElementById('reg-bldg-eol').value = calculateEndOfLifeDate(cdate, yr, life);
  };

  document.getElementById('reg-bldg-category')?.addEventListener('change', (e) => {
    const cat = e.target.value;
    document.getElementById('reg-bldg-id').value = generateBuildingId(cat, db.buildings);
    const catLife = db.settings?.serviceLifeByCategory?.[cat] ?? DEFAULT_SERVICE_LIFE_BY_CATEGORY[cat] ?? 50;
    document.getElementById('reg-bldg-life').value = catLife;
    recalcEOL();
  });

  document.getElementById('reg-bldg-cdate')?.addEventListener('change', recalcEOL);
  document.getElementById('reg-bldg-life')?.addEventListener('input', recalcEOL);

  document.getElementById('reg-bldg-taluk')?.addEventListener('change', (e) => {
    const taluk = e.target.value;
    const villages = getVillagesForTaluk(taluk, dist);
    document.getElementById('reg-bldg-village').innerHTML = villages
      .map((v) => `<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`)
      .join('');

    const sub = getEngineerForTaluk(taluk, dist);
    document.getElementById('reg-bldg-authority').value = sub.name;
    document.getElementById('reg-bldg-engineer').value = sub.engineerName;

    const coords = getTalukCoordinates(taluk, dist);
    document.getElementById('reg-bldg-lat').value = coords[0];
    document.getElementById('reg-bldg-lng').value = coords[1];
  });

  document.getElementById('back-to-buildings-btn')?.addEventListener('click', () => navigate('buildings'));
  document.getElementById('cancel-reg-btn')?.addEventListener('click', () => navigate('buildings'));

  document.getElementById('reg-bldg-image')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      uploadedImageData = reader.result;
      document.getElementById('reg-image-preview').innerHTML =
        `<img src="${uploadedImageData}" alt="Preview" style="max-height:90px;border-radius:4px;border:1px solid var(--border-light);" />`;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('building-register-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cdate = document.getElementById('reg-bldg-cdate').value;
    const life = Number(document.getElementById('reg-bldg-life').value) || 50;
    const yr = cdate ? Number(cdate.slice(0, 4)) : 2010;
    const newBuilding = {
      id: document.getElementById('reg-bldg-id').value.trim(),
      name: document.getElementById('reg-bldg-name').value.trim(),
      category: document.getElementById('reg-bldg-category').value,
      district: dist.name,
      taluk: document.getElementById('reg-bldg-taluk').value,
      village: document.getElementById('reg-bldg-village').value,
      address: document.getElementById('reg-bldg-address').value.trim(),
      department: document.getElementById('reg-bldg-dept').value,
      subdivision: document.getElementById('reg-bldg-authority').value.trim(),
      maintenanceAuthority: document.getElementById('reg-bldg-authority').value.trim(),
      constructionDate: cdate,
      yearOfConstruction: yr,
      originalConstructionCost: Number(document.getElementById('reg-bldg-cost').value) || 0,
      floors: Number(document.getElementById('reg-bldg-floors').value),
      areaSqFt: Number(document.getElementById('reg-bldg-area').value),
      constructionAgency: document.getElementById('reg-bldg-agency').value.trim(),
      structuralSystem: document.getElementById('reg-bldg-system').value,
      expectedServiceLifeYears: life,
      estimatedEndOfLifeDate: calculateEndOfLifeDate(cdate, yr, life),
      structuralCondition: document.getElementById('reg-bldg-cond').value,
      lastStructuralInspectionDate: getTodayISO(),
      nextStructuralInspectionDate: calculateEndOfLifeDate(getTodayISO(), new Date().getFullYear(), 1),
      lifecycleStage: yr >= new Date().getFullYear() - 2 ? 'Newly Constructed' : 'In Service',
      demolitionStatus: 'None',
      reconstructionStatus: 'Not Required',
      previousBuildingId: '',
      assignedEngineer: document.getElementById('reg-bldg-engineer').value.trim(),
      lat: Number(document.getElementById('reg-bldg-lat').value) || dist.center[0],
      lng: Number(document.getElementById('reg-bldg-lng').value) || dist.center[1],
      imageData: uploadedImageData
    };

    db.buildings.unshift(newBuilding);
    logActivity(db, user.name, `Registered building in ${newBuilding.taluk} Taluk`, newBuilding.id);
    saveDB(db);
    showToast(`Building ${newBuilding.id} registered in ${dist.name} District.`, 'success');
    navigate('buildings');
  });
}

export function renderBuildingsList(container, db, user, navigate, onViewBuilding) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);

  let searchQ = '';
  let talukFilter = 'All';
  let deptFilter = 'All';
  let catFilter = 'All';
  let stageFilter = 'All';
  let sortCol = 'id';
  let sortAsc = true;

  const draw = () => {
    const q = searchQ.trim().toLowerCase();
    const districtBuildings = getDistrictBuildings(db);
    const filtered = districtBuildings
      .filter((b) => {
        if (q && !b.name.toLowerCase().includes(q) && !b.id.toLowerCase().includes(q) && !(b.village || '').toLowerCase().includes(q)) return false;
        if (talukFilter !== 'All' && b.taluk !== talukFilter) return false;
        if (deptFilter !== 'All' && b.department !== deptFilter) return false;
        if (catFilter !== 'All' && b.category !== catFilter) return false;
        if (stageFilter !== 'All' && b.lifecycleStage !== stageFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const va = a[sortCol] ?? '';
        const vb = b[sortCol] ?? '';
        if (typeof va === 'number' && typeof vb === 'number') return sortAsc ? va - vb : vb - va;
        return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
      });

    container.innerHTML = `
      ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: 'Building Registry' }])}

      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHTML(dist.name)} District — Building Registry</h1>
          <p class="page-subtitle">Registered government buildings in ${escapeHTML(dist.name)} District (${filtered.length} records)</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-goto-register">
          <i data-lucide="plus" style="width:16px;height:16px;"></i> Register New Building
        </button>
      </div>

      <div class="filter-bar">
        <input type="text" class="form-control search-control" id="bldg-search" placeholder="Search by Building Name, ID, or Village/Town..." value="${escapeHTML(searchQ)}" />
        <select class="form-control" id="bldg-taluk-filter">
          <option value="All">All Taluks (${escapeHTML(dist.name)})</option>
          ${taluks.map((t) => `<option value="${escapeHTML(t)}" ${talukFilter === t ? 'selected' : ''}>${escapeHTML(t)}</option>`).join('')}
        </select>
        <select class="form-control" id="bldg-dept-filter">
          <option value="All">All Departments</option>
          ${DEPARTMENTS.map((d) => `<option value="${escapeHTML(d)}" ${deptFilter === d ? 'selected' : ''}>${escapeHTML(d)}</option>`).join('')}
        </select>
        <select class="form-control" id="bldg-cat-filter">
          <option value="All">All Categories</option>
          ${BUILDING_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}" ${catFilter === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
        </select>
        <select class="form-control" id="bldg-stage-filter">
          <option value="All">All Lifecycle Stages</option>
          ${LIFECYCLE_STAGES.map((st) => `<option value="${escapeHTML(st)}" ${stageFilter === st ? 'selected' : ''}>${escapeHTML(st)}</option>`).join('')}
        </select>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="id">Building ID</th>
                <th class="sortable" data-sort="name">Building Name</th>
                <th class="sortable" data-sort="taluk">Taluk / Village</th>
                <th>Department</th>
                <th>Lifecycle Stage</th>
                <th>Condition</th>
                <th>Maint. Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                filtered.length === 0
                  ? '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">No buildings match your filters.</td></tr>'
                  : filtered
                      .map((b) => {
                        const status = getBuildingStatus(b.id, db);
                        const age = calculateBuildingAge(b);
                        return `
                          <tr>
                            <td>
                              <a href="#profile" class="view-bldg-link" data-id="${escapeHTML(b.id)}"><strong>${escapeHTML(b.id)}</strong></a>
                            </td>
                            <td>
                              <div style="font-weight:600;">${escapeHTML(b.name)}</div>
                              <div style="font-size:11.5px;color:var(--text-muted);">
                                ${escapeHTML(b.category)} &bull; Built ${b.yearOfConstruction} (${age} yrs) &bull; ${b.floors} Floors
                              </div>
                            </td>
                            <td>
                              <div><strong>${escapeHTML(b.taluk)}</strong></div>
                              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHTML(b.village || '—')}</div>
                            </td>
                            <td style="font-size:12px;">${escapeHTML(b.department)}</td>
                            <td>${renderBadge(b.lifecycleStage)}</td>
                            <td>${renderBadge(b.structuralCondition)}</td>
                            <td>${renderBadge(status)}</td>
                            <td>
                              <div style="display:flex;gap:6px;">
                                <button type="button" class="btn btn-secondary btn-sm view-bldg-btn" data-id="${escapeHTML(b.id)}" title="Open 9-Tab Profile">
                                  <i data-lucide="eye" style="width:14px;height:14px;"></i>
                                </button>
                                <button type="button" class="btn btn-secondary btn-sm edit-bldg-btn" data-id="${escapeHTML(b.id)}" title="Edit Building">
                                  <i data-lucide="edit-2" style="width:14px;height:14px;"></i>
                                </button>
                                <button type="button" class="btn btn-danger btn-sm del-bldg-btn" data-id="${escapeHTML(b.id)}" title="Delete Building">
                                  <i data-lucide="trash-2" style="width:14px;height:14px;"></i>
                                </button>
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

    document.getElementById('btn-goto-register')?.addEventListener('click', () => navigate('building-register'));
    document.getElementById('bldg-search')?.addEventListener('input', (e) => {
      searchQ = e.target.value;
      draw();
      const input = document.getElementById('bldg-search');
      input?.focus();
      input?.setSelectionRange(searchQ.length, searchQ.length);
    });
    document.getElementById('bldg-taluk-filter')?.addEventListener('change', (e) => {
      talukFilter = e.target.value;
      draw();
    });
    document.getElementById('bldg-dept-filter')?.addEventListener('change', (e) => {
      deptFilter = e.target.value;
      draw();
    });
    document.getElementById('bldg-cat-filter')?.addEventListener('change', (e) => {
      catFilter = e.target.value;
      draw();
    });
    document.getElementById('bldg-stage-filter')?.addEventListener('change', (e) => {
      stageFilter = e.target.value;
      draw();
    });

    container.querySelectorAll('th.sortable').forEach((th) => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-sort');
        if (sortCol === col) sortAsc = !sortAsc;
        else {
          sortCol = col;
          sortAsc = true;
        }
        draw();
      });
    });

    container.querySelectorAll('.view-bldg-btn, .view-bldg-link').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        onViewBuilding(el.getAttribute('data-id'), 'overview');
      });
    });

    container.querySelectorAll('.edit-bldg-btn').forEach((btn) => {
      btn.addEventListener('click', () => openEditBuildingModal(btn.getAttribute('data-id'), db, user, draw));
    });

    container.querySelectorAll('.del-bldg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const b = db.buildings.find((x) => x.id === id);
        if (window.confirm(`Delete building "${b?.name}" (${id})?`)) {
          db.buildings = db.buildings.filter((x) => x.id !== id);
          db.schedules = db.schedules.filter((s) => s.buildingId !== id);
          logActivity(db, user.name, `Deleted building ${b?.name || id}`, id);
          saveDB(db);
          showToast(`Building ${id} deleted.`, 'success');
          draw();
        }
      });
    });
  };

  draw();
}

const PROFILE_TABS = [
  { id: 'overview', label: '1. Overview' },
  { id: 'info', label: '2. Building Information' },
  { id: 'timeline', label: '3. Lifecycle Timeline' },
  { id: 'maintenance', label: '4. Maintenance History' },
  { id: 'inspections', label: '5. Structural Inspections' },
  { id: 'renovation', label: '6. Renovation History' },
  { id: 'demolition', label: '7. Demolition Records' },
  { id: 'reconstruction', label: '8. Reconstruction History' },
  { id: 'documents', label: '9. Documents & Photographs' }
];

export function renderBuildingDetailsPage(container, db, user, buildingId, initialTab = 'overview', navigate, onViewBuilding) {
  let activeTab = initialTab || 'overview';
  const reminderDays = db.settings?.reminderDays ?? 30;

  const draw = () => {
    const b = db.buildings.find((x) => x.id === buildingId);
    if (!b) {
      container.innerHTML = `<div class="card card-body"><h3>Building not found</h3><button type="button" class="btn btn-secondary" id="back-b-btn">Back</button></div>`;
      document.getElementById('back-b-btn')?.addEventListener('click', () => navigate('buildings'));
      return;
    }

    const age = calculateBuildingAge(b);
    const remLife = calculateRemainingServiceLife(b);
    const eolAlert = getEndOfLifeWarningLevel(b, db.settings);
    const maintStatus = getBuildingStatus(b.id, db);
    const schedules = db.schedules.filter((s) => s.buildingId === b.id);
    const history = (db.maintenanceHistory || []).filter((m) => m.buildingId === b.id);
    const inspections = db.inspections.filter((i) => i.buildingId === b.id);
    const workOrders = db.workOrders.filter((w) => w.buildingId === b.id);
    const demolitions = (db.demolitions || []).filter((d) => d.buildingId === b.id);
    const reconstructions = (db.reconstructions || []).filter(
      (r) => r.originalBuildingId === b.id || r.registeredNewBuildingId === b.id
    );

    let tabContentHTML = '';

    if (activeTab === 'overview') {
      tabContentHTML = `
        <div class="summary-grid">
          <div class="summary-card">
            <div>
              <div class="summary-label">Building Age</div>
              <div class="summary-value">${age} yrs</div>
              <div class="summary-hint">Constructed ${formatDisplayDate(b.constructionDate) || b.yearOfConstruction}</div>
            </div>
          </div>
          <div class="summary-card accent-gold">
            <div>
              <div class="summary-label">Est. Remaining Life</div>
              <div class="summary-value">${remLife !== null ? `${remLife} yrs` : '—'}</div>
              <div class="summary-hint">Est. EOL: ${formatDisplayDate(b.estimatedEndOfLifeDate)}</div>
            </div>
          </div>
          <div class="summary-card accent-blue">
            <div>
              <div class="summary-label">Structural Condition</div>
              <div style="margin-top:8px;">${renderBadge(b.structuralCondition)}</div>
              <div class="summary-hint">Last Insp: ${formatDisplayDate(b.lastStructuralInspectionDate)}</div>
            </div>
          </div>
          <div class="summary-card accent-green">
            <div>
              <div class="summary-label">Lifecycle Stage</div>
              <div style="margin-top:8px;">${renderBadge(b.lifecycleStage)}</div>
              <div class="summary-hint">${renderBadge(eolAlert.badge)}</div>
            </div>
          </div>
        </div>
        <div class="grid-2-cols">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Quick Asset Summary</h3></div>
            <div class="card-body">
              <p style="margin:0 0 8px;"><strong>Department:</strong> ${escapeHTML(b.department)}</p>
              <p style="margin:0 0 8px;"><strong>Jurisdiction:</strong> ${escapeHTML(b.taluk)} Taluk, ${escapeHTML(b.village || '')}, ${escapeHTML(b.district)} District</p>
              <p style="margin:0 0 8px;"><strong>Maintenance Authority:</strong> ${escapeHTML(b.maintenanceAuthority)}</p>
              <p style="margin:0 0 8px;"><strong>Assigned Engineer:</strong> ${escapeHTML(b.assignedEngineer)}</p>
              <p style="margin:0;"><strong>Structural System:</strong> ${escapeHTML(b.structuralSystem || 'RCC Framed Structure')}</p>
              ${
                b.previousBuildingId
                  ? `<p style="margin:10px 0 0;"><strong>Predecessor Asset:</strong> <a href="#prev" class="jump-bldg" data-id="${escapeHTML(b.previousBuildingId)}">${escapeHTML(b.previousBuildingId)}</a></p>`
                  : ''
              }
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Building Photograph</h3></div>
            <div class="card-body" style="text-align:center;">
              <img src="${b.imageData || tnGovBuildingImg}" alt="${escapeHTML(b.name)}" style="max-height:200px;max-width:100%;object-fit:cover;border-radius:6px;border:1px solid var(--border-light);" />
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === 'info') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Complete Building Information</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="prof-edit-btn">Edit Details</button>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div><div class="form-label">Building ID</div><div>${escapeHTML(b.id)}</div></div>
              <div><div class="form-label">Building Name</div><div>${escapeHTML(b.name)}</div></div>
              <div><div class="form-label">Category</div><div>${escapeHTML(b.category)}</div></div>
              <div><div class="form-label">District / Taluk / Village</div><div>${escapeHTML(b.district)} / ${escapeHTML(b.taluk)} / ${escapeHTML(b.village || '—')}</div></div>
              <div><div class="form-label">Department</div><div>${escapeHTML(b.department)}</div></div>
              <div><div class="form-label">Maintenance Authority</div><div>${escapeHTML(b.maintenanceAuthority)}</div></div>
              <div><div class="form-label">Construction Date / Year</div><div>${formatDisplayDate(b.constructionDate)} (${b.yearOfConstruction})</div></div>
              <div><div class="form-label">Original Construction Cost</div><div>${formatINR(b.originalConstructionCost)}</div></div>
              <div><div class="form-label">Construction Agency</div><div>${escapeHTML(b.constructionAgency || 'PWD')}</div></div>
              <div><div class="form-label">Structural System</div><div>${escapeHTML(b.structuralSystem || 'RCC Framed Structure')}</div></div>
              <div><div class="form-label">Floors &amp; Area</div><div>${b.floors} Floors &bull; ${Number(b.areaSqFt).toLocaleString('en-IN')} sq.ft</div></div>
              <div><div class="form-label">Assigned Engineer</div><div>${escapeHTML(b.assignedEngineer)}</div></div>
              <div class="full-width"><div class="form-label">Full Address</div><div>${escapeHTML(b.address)}</div></div>
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === 'timeline') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">11-Stage Building Lifecycle Timeline</h3>
            <button type="button" class="btn btn-primary btn-sm" id="prof-lc-edit-btn">Update Lifecycle / Lifespan</button>
          </div>
          <div class="card-body">
            ${renderLifecycleTimelineHTML(b)}
            <div class="notice-box warning" style="margin-bottom:0;">
              Expected Service Life: <strong>${b.expectedServiceLifeYears} years</strong> &bull;
              Estimated End-of-Service-Life: <strong>${formatDisplayDate(b.estimatedEndOfLifeDate)}</strong> &bull;
              Planning indicator only (not an automatic demolition trigger).
            </div>
          </div>
        </div>
      `;
    } else if (activeTab === 'maintenance') {
      tabContentHTML = `
        <div class="card" style="margin-bottom:16px;">
          <div class="card-header">
            <h3 class="card-title">Active Maintenance Schedules (${schedules.length})</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="prof-goto-sched">Manage Schedules</button>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Category</th><th>Last Completed</th><th>Interval</th><th>Next Due</th><th>Est. Cost</th><th>Status</th></tr></thead>
              <tbody>
                ${
                  schedules.length === 0
                    ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No schedules configured.</td></tr>'
                    : schedules
                        .map((s) => `
                          <tr>
                            <td><strong>${escapeHTML(s.category)}</strong></td>
                            <td>${formatDisplayDate(s.lastCompletedDate)}</td>
                            <td>${s.intervalValue} ${escapeHTML(s.intervalUnit)}</td>
                            <td><strong>${formatDisplayDate(s.nextDueDate)}</strong></td>
                            <td>${formatINR(s.estimatedCost)}</td>
                            <td>${renderBadge(computeScheduleStatus(s, reminderDays))}</td>
                          </tr>`)
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Completed Maintenance History (${history.length})</h3></div>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Date</th><th>Category</th><th>Cost</th><th>Contractor</th><th>Verified By</th><th>Remarks</th></tr></thead>
              <tbody>
                ${
                  history.length === 0
                    ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No completed records logged yet.</td></tr>'
                    : history
                        .map((h) => `
                          <tr>
                            <td>${formatDisplayDate(h.completedDate)}</td>
                            <td><strong>${escapeHTML(h.category)}</strong></td>
                            <td>${formatINR(h.cost)}</td>
                            <td>${escapeHTML(h.contractorName)}</td>
                            <td>${escapeHTML(h.verifiedBy)}</td>
                            <td>${escapeHTML(h.remarks)}</td>
                          </tr>`)
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (activeTab === 'inspections') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Structural Inspections (${inspections.length})</h3>
            <button type="button" class="btn btn-primary btn-sm" id="prof-goto-insp">+ Record Inspection</button>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>ID / Date</th><th>Type</th><th>Structural Condition</th><th>Component Observations</th><th>Recommended Action</th><th>Approval</th></tr></thead>
              <tbody>
                ${
                  inspections.length === 0
                    ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No structural inspections recorded.</td></tr>'
                    : inspections
                        .map((i) => `
                          <tr>
                            <td><strong>${escapeHTML(i.id)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${formatDisplayDate(i.inspectionDate)}</div></td>
                            <td>${escapeHTML(i.inspectionType || 'Routine Structural')}</td>
                            <td>${renderBadge(i.structuralCondition)}</td>
                            <td style="font-size:12px;max-width:280px;">
                              <div><strong>Roof:</strong> ${escapeHTML(i.roofCondition || '—')}</div>
                              <div><strong>Beams/Cols:</strong> ${escapeHTML(i.columnBeamCondition || '—')}</div>
                              <div><strong>Notes:</strong> ${escapeHTML(i.observations)}</div>
                            </td>
                            <td>${escapeHTML(i.recommendedAction)}</td>
                            <td>${renderBadge(i.approvalStatus || 'Pending Review')}</td>
                          </tr>`)
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (activeTab === 'renovation') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Renovation &amp; Work Order History (${workOrders.length})</h3>
          </div>
          <div class="table-responsive">
            <table class="data-table">
              <thead><tr><th>Work Order</th><th>Work Category</th><th>Contractor</th><th>Budget</th><th>Progress</th><th>Status</th></tr></thead>
              <tbody>
                ${
                  workOrders.length === 0
                    ? '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">No renovation work orders for this building.</td></tr>'
                    : workOrders
                        .map((w) => `
                          <tr>
                            <td><strong>${escapeHTML(w.id)}</strong></td>
                            <td>${escapeHTML(w.category)}</td>
                            <td>${escapeHTML(w.contractorName)}</td>
                            <td>${formatINR(w.approvedBudget)}</td>
                            <td>${w.progress}%</td>
                            <td>${renderBadge(w.status)}</td>
                          </tr>`)
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (activeTab === 'demolition') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Demolition Records (${demolitions.length})</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="prof-goto-dem">Open Demolition Module</button>
          </div>
          <div class="card-body">
            ${
              demolitions.length === 0
                ? `<div style="color:var(--text-muted);">No demolition recommendations or approvals recorded. Demolition Status: ${renderBadge(b.demolitionStatus || 'None')}</div>`
                : demolitions
                    .map((d) => `
                      <div style="border:1px solid var(--border-light);border-radius:6px;padding:12px;margin-bottom:10px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                          <strong>${escapeHTML(d.id)} (Inspection Ref: ${escapeHTML(d.structuralAssessmentRef)})</strong>
                          ${renderBadge(d.approvalStatus)}
                        </div>
                        <div style="font-size:12.5px;"><strong>Assessment:</strong> ${escapeHTML(d.engineerAssessment)}</div>
                        <div style="font-size:12.5px;"><strong>Justification:</strong> ${escapeHTML(d.justification)}</div>
                        <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
                          Authority: ${escapeHTML(d.approvalAuthority)} &bull; Est Cost: ${formatINR(d.estimatedCost)} &bull; Actual Cost: ${d.actualCost ? formatINR(d.actualCost) : '—'}
                        </div>
                      </div>`)
                    .join('')
            }
          </div>
        </div>
      `;
    } else if (activeTab === 'reconstruction') {
      tabContentHTML = `
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Reconstruction History (${reconstructions.length})</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="prof-goto-rec">Open Reconstruction Module</button>
          </div>
          <div class="card-body">
            ${
              reconstructions.length === 0
                ? `<div style="color:var(--text-muted);">No reconstruction projects linked to this asset. Status: ${renderBadge(b.reconstructionStatus || 'Not Required')}</div>`
                : reconstructions
                    .map((r) => `
                      <div style="border:1px solid var(--border-light);border-radius:6px;padding:12px;margin-bottom:10px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                          <strong>${escapeHTML(r.id)} — ${escapeHTML(r.proposedBuildingType)} (${r.proposedFloors} Floors)</strong>
                          ${renderBadge(r.tenderStatus)}
                        </div>
                        <div style="font-size:12.5px;">Original Asset: <strong>${escapeHTML(r.originalBuildingId)}</strong> &bull; Progress: <strong>${r.progress}%</strong> &bull; Budget: ${formatINR(r.approvedBudget)}</div>
                        <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
                          Contractor: ${escapeHTML(r.contractorName)} &bull; Registered New Building: ${r.registeredNewBuildingId ? escapeHTML(r.registeredNewBuildingId) : 'Pending Completion'}
                        </div>
                      </div>`)
                    .join('')
            }
          </div>
        </div>
      `;
    } else if (activeTab === 'documents') {
      const docs = [
        ...inspections.filter((i) => i.supportingReportName).map((i) => ({ source: i.id, name: i.supportingReportName, type: 'Inspection Report', date: i.inspectionDate })),
        ...demolitions.filter((d) => d.supportingReport).map((d) => ({ source: d.id, name: d.supportingReport, type: 'Demolition Report', date: d.approvalDate || '—' })),
        ...reconstructions.filter((r) => r.completionCertificate).map((r) => ({ source: r.id, name: r.completionCertificate, type: 'Completion Certificate', date: r.actualCompletionDate || '—' }))
      ];

      tabContentHTML = `
        <div class="grid-2-cols">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Building &amp; Site Photographs</h3></div>
            <div class="card-body">
              <img src="${b.imageData || tnGovBuildingImg}" alt="${escapeHTML(b.name)}" style="width:100%;max-height:240px;object-fit:cover;border-radius:6px;border:1px solid var(--border-light);" />
              ${inspections
                .filter((i) => i.photoData || i.photoName)
                .map(
                  (i) => `
                  <div style="margin-top:10px;padding:8px;border:1px solid var(--border-light);border-radius:4px;font-size:12px;">
                    <strong>${escapeHTML(i.id)}:</strong> ${escapeHTML(i.photoName || 'Inspection Photo')}
                    ${i.photoData ? `<img src="${i.photoData}" style="display:block;max-height:110px;margin-top:6px;border-radius:4px;" />` : ''}
                  </div>`
                )
                .join('')}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><h3 class="card-title">Supporting Reports &amp; Certificates (${docs.length})</h3></div>
            <div class="table-responsive">
              <table class="data-table">
                <thead><tr><th>Document Name</th><th>Type</th><th>Ref</th></tr></thead>
                <tbody>
                  ${
                    docs.length === 0
                      ? '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);">No supporting document filenames attached.</td></tr>'
                      : docs.map((d) => `<tr><td><code>${escapeHTML(d.name)}</code></td><td>${escapeHTML(d.type)}</td><td>${escapeHTML(d.source)}</td></tr>`).join('')
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      ${renderBreadcrumbs([
        { label: 'Dashboard', route: 'dashboard' },
        { label: 'Building Registry', route: 'buildings' },
        { label: b.id }
      ])}

      <div class="page-header">
        <div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1 class="page-title">${escapeHTML(b.name)}</h1>
            ${renderBadge(b.lifecycleStage)}
            ${renderBadge(maintStatus)}
          </div>
          <p class="page-subtitle">
            ID: <strong>${escapeHTML(b.id)}</strong> &bull; ${escapeHTML(b.taluk)} Taluk, ${escapeHTML(b.district)} District &bull; ${escapeHTML(b.category)}
          </p>
        </div>
        <div class="header-actions no-print">
          <button type="button" class="btn btn-secondary" id="prof-print-btn">
            <i data-lucide="printer" style="width:15px;height:15px;"></i> Print
          </button>
          <button type="button" class="btn btn-secondary" id="prof-export-btn">
            <i data-lucide="download" style="width:15px;height:15px;"></i> Export Profile
          </button>
          <button type="button" class="btn btn-primary" id="prof-back-btn">
            <i data-lucide="arrow-left" style="width:15px;height:15px;"></i> Back to Registry
          </button>
        </div>
      </div>

      <div class="tabs-bar no-print">
        ${PROFILE_TABS.map(
          (t) => `<button type="button" class="tab-btn ${activeTab === t.id ? 'active' : ''}" data-ptab="${t.id}">${escapeHTML(t.label)}</button>`
        ).join('')}
      </div>

      <div>${tabContentHTML}</div>
    `;

    refreshIcons();
    bindBreadcrumbEvents(container, navigate);

    container.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ptab');
        draw();
      });
    });

    document.getElementById('prof-back-btn')?.addEventListener('click', () => navigate('buildings'));
    document.getElementById('prof-print-btn')?.addEventListener('click', () => window.print());
    document.getElementById('prof-export-btn')?.addEventListener('click', () => {
      const payload = JSON.stringify({ building: b, schedules, history, inspections, workOrders, demolitions, reconstructions }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${b.id}_lifecycle_profile.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported lifecycle profile for ${b.id}.`, 'success');
    });

    document.getElementById('prof-edit-btn')?.addEventListener('click', () => openEditBuildingModal(b.id, db, user, draw));
    document.getElementById('prof-lc-edit-btn')?.addEventListener('click', () => openLifecycleUpdateModal(b.id, db, user, draw));
    document.getElementById('prof-goto-sched')?.addEventListener('click', () => navigate('maintenance'));
    document.getElementById('prof-goto-insp')?.addEventListener('click', () => navigate('inspections'));
    document.getElementById('prof-goto-dem')?.addEventListener('click', () => navigate('demolition'));
    document.getElementById('prof-goto-rec')?.addEventListener('click', () => navigate('reconstruction'));

    container.querySelectorAll('.jump-bldg').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        onViewBuilding(a.getAttribute('data-id'), 'overview');
      });
    });
  };

  draw();
}

export function openBuildingDetailsModal(buildingId, db) {
  const b = db.buildings.find((x) => x.id === buildingId);
  if (!b) return;
  const age = calculateBuildingAge(b);
  openModal({
    title: `Quick Profile — ${b.id}`,
    large: true,
    bodyHTML: `
      <p><strong>${escapeHTML(b.name)}</strong> ${renderBadge(b.lifecycleStage)} ${renderBadge(b.structuralCondition)}</p>
      <p style="font-size:13px;color:var(--text-secondary);">
        ${escapeHTML(b.taluk)} Taluk, ${escapeHTML(b.district)} District &bull; Built ${b.yearOfConstruction} (${age} yrs) &bull; Est. End of Life: ${formatDisplayDate(b.estimatedEndOfLifeDate)}
      </p>
      <p style="font-size:13px;"><strong>Department:</strong> ${escapeHTML(b.department)} | <strong>Engineer:</strong> ${escapeHTML(b.assignedEngineer)}</p>
    `
  });
}

function openEditBuildingModal(buildingId, db, user, onSaved) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const b = db.buildings.find((x) => x.id === buildingId);
  if (!b) return;
  const villages = getVillagesForTaluk(b.taluk, dist);

  openModal({
    title: `Edit Building (${dist.name} District) — ${b.id}`,
    large: true,
    bodyHTML: `
      <form id="edit-bldg-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Building Name <span class="req">*</span></label>
            <input type="text" class="form-control" id="eb-name" value="${escapeHTML(b.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-control" id="eb-cat">
              ${BUILDING_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}" ${b.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Taluk (${escapeHTML(dist.name)})</label>
            <select class="form-control" id="eb-taluk">
              ${taluks.map((t) => `<option value="${escapeHTML(t)}" ${b.taluk === t ? 'selected' : ''}>${escapeHTML(t)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Village / Town</label>
            <select class="form-control" id="eb-village">
              ${villages.map((v) => `<option value="${escapeHTML(v)}" ${b.village === v ? 'selected' : ''}>${escapeHTML(v)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Department</label>
            <select class="form-control" id="eb-dept">
              ${DEPARTMENTS.map((d) => `<option value="${escapeHTML(d)}" ${b.department === d ? 'selected' : ''}>${escapeHTML(d)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Assigned Engineer</label>
            <input type="text" class="form-control" id="eb-eng" value="${escapeHTML(b.assignedEngineer)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Maintenance Authority</label>
            <input type="text" class="form-control" id="eb-auth" value="${escapeHTML(b.maintenanceAuthority)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Floors / Area (sq.ft)</label>
            <div style="display:flex;gap:8px;">
              <input type="number" class="form-control" id="eb-floors" value="${b.floors}" min="1" required />
              <input type="number" class="form-control" id="eb-area" value="${b.areaSqFt}" min="100" required />
            </div>
          </div>
          <div class="form-group full-width">
            <label class="form-label">Address</label>
            <textarea rows="2" class="form-control" id="eb-addr" required>${escapeHTML(b.address)}</textarea>
          </div>
        </div>
        <div class="modal-footer" style="padding-right:0;padding-bottom:0;">
          <button type="submit" class="btn btn-primary">Save Changes</button>
        </div>
      </form>
    `,
    onMount: (close) => {
      document.getElementById('eb-taluk')?.addEventListener('change', (e) => {
        const vs = getVillagesForTaluk(e.target.value, dist);
        document.getElementById('eb-village').innerHTML = vs
          .map((v) => `<option value="${escapeHTML(v)}">${escapeHTML(v)}</option>`)
          .join('');
        const sub = getEngineerForTaluk(e.target.value, dist);
        document.getElementById('eb-auth').value = sub.name;
        document.getElementById('eb-eng').value = sub.engineerName;
      });

      document.getElementById('edit-bldg-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        b.name = document.getElementById('eb-name').value.trim();
        b.category = document.getElementById('eb-cat').value;
        b.district = dist.name;
        b.taluk = document.getElementById('eb-taluk').value;
        b.village = document.getElementById('eb-village').value;
        b.department = document.getElementById('eb-dept').value;
        b.maintenanceAuthority = document.getElementById('eb-auth').value.trim();
        b.subdivision = b.maintenanceAuthority;
        b.assignedEngineer = document.getElementById('eb-eng').value.trim();
        b.floors = Number(document.getElementById('eb-floors').value);
        b.areaSqFt = Number(document.getElementById('eb-area').value);
        b.address = document.getElementById('eb-addr').value.trim();

        logActivity(db, user.name, `Updated building ${b.name}`, b.id);
        saveDB(db);
        close();
        showToast(`Updated ${b.id} successfully.`, 'success');
        onSaved();
      });
    }
  });
}
