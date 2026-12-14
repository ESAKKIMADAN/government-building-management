import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getActiveDistrict, getTalukList } from './config.js';
import {
  BUILDING_CATEGORIES,
  RENOVATION_WORK_ITEMS,
  addDaysISO,
  exportBuildingsToCSV,
  formatDisplayDate,
  generateBuildingId,
  getBuildingCoordinates,
  getBuildingRenovationHistory,
  getBuildingRenovationStatus,
  getTargetRenovationDate,
  getTodayISO,
  saveDB
} from './data.js';
import {
  downloadSampleExcelTemplate,
  extractTextFromImageFile,
  extractTextFromPDFFile,
  parseBuildingFieldsFromText,
  parseExcelOrCSVFile
} from './importer.js';
import { escapeHTML, openModal, refreshIcons, renderBadge, showToast } from './ui.js';

function getDefaultBuildingDraft() {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  return {
    id: '',
    name: '',
    category: BUILDING_CATEGORIES[0],
    taluk: taluks[0] || dist.name,
    village: '',
    department: 'School Education Department',
    constructionDate: '',
    lastRenovationDate: '',
    nextRenovationDate: '',
    demolitionDate: '',
    nextRenovationItem: RENOVATION_WORK_ITEMS[0],
    remarks: ''
  };
}

function buildBuildingFormHTML(b, isEdit, taluks, { showCancel = false } = {}) {
  return `
    <form id="building-record-form">
      <div class="form-grid">
        <div class="form-group full-width">
          <label class="form-label" for="bf-name">Building Name <span class="req">*</span></label>
          <input type="text" class="form-control" id="bf-name" value="${escapeHTML(b.name)}" placeholder="e.g., Government Higher Secondary School, Tambaram" required />
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-cat">Category <span class="req">*</span></label>
          <select class="form-control" id="bf-cat" required>
            ${BUILDING_CATEGORIES.map(
              (c) => `<option value="${escapeHTML(c)}" ${b.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`
            ).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-taluk">Taluk <span class="req">*</span></label>
          <select class="form-control" id="bf-taluk" required>
            ${taluks.map(
              (t) => `<option value="${escapeHTML(t)}" ${b.taluk === t ? 'selected' : ''}>${escapeHTML(t)}</option>`
            ).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-dept">Department</label>
          <input type="text" class="form-control" id="bf-dept" value="${escapeHTML(b.department)}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-const-date">Construction Date</label>
          <input type="date" class="form-control" id="bf-const-date" value="${escapeHTML(b.constructionDate || '')}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-last-ren">Last Renovation Date</label>
          <input type="date" class="form-control" id="bf-last-ren" value="${escapeHTML(b.lastRenovationDate || '')}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-next-ren">Next Renovation Date</label>
          <input type="date" class="form-control" id="bf-next-ren" value="${escapeHTML(b.nextRenovationDate || '')}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="bf-dem-date">Demolition Date (if applicable)</label>
          <input type="date" class="form-control" id="bf-dem-date" value="${escapeHTML(b.demolitionDate || '')}" />
        </div>

        <div class="form-group full-width">
          <label class="form-label" for="bf-next-item">What to Renovate Next <span class="req">*</span></label>
          <input
            type="text"
            class="form-control"
            id="bf-next-item"
            list="renovation-items-list"
            value="${escapeHTML(b.nextRenovationItem || '')}"
            required
          />
          <datalist id="renovation-items-list">
            ${RENOVATION_WORK_ITEMS.map((item) => `<option value="${escapeHTML(item)}"></option>`).join('')}
          </datalist>
        </div>

        <div class="form-group full-width">
          <label class="form-label" for="bf-remarks">Remarks</label>
          <input type="text" class="form-control" id="bf-remarks" value="${escapeHTML(b.remarks || '')}" />
        </div>
      </div>

      <div class="modal-footer" style="padding: 18px 0 0; margin-top: 18px;">
        ${
          isEdit
            ? '<button type="button" class="btn btn-secondary" id="bf-delete-btn" style="margin-right:auto;">Delete Record</button>'
            : ''
        }
        ${
          showCancel
            ? '<button type="button" class="btn btn-secondary" id="bf-cancel-btn">Cancel</button>'
            : ''
        }
        <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Building'}</button>
      </div>
    </form>
  `;
}

function bindBuildingFormEvents(db, existingBuilding, isEdit, onSaved, onCancel) {
  const b = existingBuilding || getDefaultBuildingDraft();

  document.getElementById('bf-cancel-btn')?.addEventListener('click', () => {
    if (typeof onCancel === 'function') onCancel();
  });

  document.getElementById('bf-delete-btn')?.addEventListener('click', () => {
    db.buildings = db.buildings.filter((x) => x.id !== b.id);
    saveDB(db);
    showToast(`Deleted building ${b.id}.`);
    if (typeof onSaved === 'function') onSaved();
  });

  document.getElementById('building-record-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const category = document.getElementById('bf-cat').value;
    const payload = {
      id: isEdit ? b.id : generateBuildingId(category, db.buildings),
      name: document.getElementById('bf-name').value.trim(),
      category,
      taluk: document.getElementById('bf-taluk').value,
      village: b.village || document.getElementById('bf-taluk').value,
      department: document.getElementById('bf-dept').value.trim() || 'Public Works Department (PWD)',
      constructionDate: document.getElementById('bf-const-date').value,
      lastRenovationDate: document.getElementById('bf-last-ren').value,
      nextRenovationDate: document.getElementById('bf-next-ren').value,
      demolitionDate: document.getElementById('bf-dem-date').value,
      nextRenovationItem: document.getElementById('bf-next-item').value.trim(),
      remarks: document.getElementById('bf-remarks').value.trim()
    };

    if (isEdit) {
      Object.assign(existingBuilding, payload);
      showToast(`Updated ${payload.id}.`);
    } else {
      db.buildings.unshift(payload);
      showToast(`Added ${payload.id} to database.`);
    }

    saveDB(db);
    if (typeof onSaved === 'function') onSaved(payload);
  });
}

function applyDraftToForm(fields) {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined && val !== null) el.value = val;
  };
  setVal('bf-name', fields.name || '');
  setVal('bf-cat', fields.category || BUILDING_CATEGORIES[0]);
  setVal('bf-taluk', fields.taluk || '');
  setVal('bf-dept', fields.department || '');
  setVal('bf-const-date', fields.constructionDate || '');
  setVal('bf-last-ren', fields.lastRenovationDate || '');
  setVal('bf-next-ren', fields.nextRenovationDate || '');
  setVal('bf-dem-date', fields.demolitionDate || '');
  setVal('bf-next-item', fields.nextRenovationItem || RENOVATION_WORK_ITEMS[0]);
  setVal('bf-remarks', fields.remarks || '');
}

export function renderAddBuildingPage(container, db, onSaved, onCancel) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const draft = getDefaultBuildingDraft();
  let parsedExcelRows = [];

  container.innerHTML = `
    <div class="page-header">
      <div>
        <h1 class="page-title">Add New Building Record</h1>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" id="btn-sample-excel">
          <i data-lucide="download" style="width:15px;height:15px;"></i> Sample Excel
        </button>
      </div>
    </div>

    <div class="card" style="margin-bottom: 18px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Import from Excel, Picture, or PDF</h2>
        </div>
      </div>
      <div style="padding: 18px 24px;">
        <label class="import-dropzone" id="import-dropzone" for="import-file-input">
          <input
            type="file"
            id="import-file-input"
            accept=".xlsx,.xls,.csv,.png,.jpg,.jpeg,.webp,.pdf"
            hidden
          />
          <i data-lucide="upload" style="width:22px;height:22px;"></i>
          <div>
            <strong>Click to upload or drop a file</strong>
            <div class="cell-sub">Excel (.xlsx, .xls, .csv), Picture (.png, .jpg, .webp), or PDF (.pdf including scanned pictures)</div>
          </div>
        </label>

        <div id="import-status-box" class="import-status-box" hidden></div>
        <div id="import-preview-slot"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Building Details (${escapeHTML(dist.name)} District)</h2>
        </div>
      </div>
      <div style="padding: 22px 24px;">
        ${buildBuildingFormHTML(draft, false, taluks, { showCancel: true })}
      </div>
    </div>
  `;

  refreshIcons();
  bindBuildingFormEvents(db, null, false, onSaved, onCancel);

  const statusBox = document.getElementById('import-status-box');
  const previewSlot = document.getElementById('import-preview-slot');
  const dropzone = document.getElementById('import-dropzone');
  const fileInput = document.getElementById('import-file-input');

  const setStatus = (msg) => {
    if (!statusBox) return;
    if (!msg) {
      statusBox.hidden = true;
      statusBox.textContent = '';
      return;
    }
    statusBox.hidden = false;
    statusBox.textContent = msg;
  };

  const handleSelectedFile = async (file) => {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    previewSlot.innerHTML = '';
    parsedExcelRows = [];

    try {
      if (['xlsx', 'xls', 'csv'].includes(ext)) {
        setStatus(`Reading spreadsheet "${file.name}"...`);
        parsedExcelRows = await parseExcelOrCSVFile(file);
        setStatus(`Found ${parsedExcelRows.length} building record(s) in "${file.name}".`);

        previewSlot.innerHTML = `
          <div class="import-preview-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-import-all-rows">
              Import All (${parsedExcelRows.length}) Buildings
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-fill-first-row">
              Fill Form with First Row
            </button>
          </div>
          <div class="table-responsive" style="margin-top:12px;border:1px solid var(--wise-border);border-radius:14px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Building Name</th>
                  <th>Category</th>
                  <th>Taluk</th>
                  <th>Last Renovation</th>
                  <th>Next Renovation</th>
                  <th>Demolition Date</th>
                </tr>
              </thead>
              <tbody>
                ${parsedExcelRows
                  .slice(0, 10)
                  .map(
                    (r) => `
                  <tr>
                    <td><strong>${escapeHTML(r.name)}</strong></td>
                    <td>${escapeHTML(r.category)}</td>
                    <td>${escapeHTML(r.taluk)}</td>
                    <td>${formatDisplayDate(r.lastRenovationDate)}</td>
                    <td>${formatDisplayDate(r.nextRenovationDate)}</td>
                    <td>${formatDisplayDate(r.demolitionDate)}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;

        document.getElementById('btn-import-all-rows')?.addEventListener('click', () => {
          parsedExcelRows
            .slice()
            .reverse()
            .forEach((row) => {
              const id = generateBuildingId(row.category, db.buildings);
              db.buildings.unshift({ id, ...row });
            });
          saveDB(db);
          showToast(`Imported ${parsedExcelRows.length} building(s) into database.`);
          if (typeof onSaved === 'function') onSaved();
        });

        document.getElementById('btn-fill-first-row')?.addEventListener('click', () => {
          if (parsedExcelRows[0]) {
            applyDraftToForm(parsedExcelRows[0]);
            showToast('First row filled into the form below.');
          }
        });
        return;
      }

      if (['png', 'jpg', 'jpeg', 'webp'].includes(ext) || file.type.startsWith('image/')) {
        const previewUrl = URL.createObjectURL(file);
        const extractedText = await extractTextFromImageFile(file, setStatus);
        const parsed = parseBuildingFieldsFromText(extractedText, file.name);
        applyDraftToForm(parsed);
        setStatus(`Extracted fields from picture "${file.name}" into the form below.`);

        previewSlot.innerHTML = `
          <div class="import-media-preview">
            <img src="${previewUrl}" alt="Uploaded building document" />
            <div style="flex:1;min-width:0;">
              <label class="form-label" for="import-raw-text">Extracted Text</label>
              <textarea id="import-raw-text" class="form-control" rows="4" readonly>${escapeHTML(extractedText || 'No readable text detected — edit form fields manually.')}</textarea>
            </div>
          </div>
        `;
        return;
      }

      if (ext === 'pdf' || file.type === 'application/pdf') {
        const extractedText = await extractTextFromPDFFile(file, setStatus);
        const parsed = parseBuildingFieldsFromText(extractedText, file.name);
        applyDraftToForm(parsed);
        setStatus(`Extracted fields from PDF "${file.name}" into the form below.`);

        previewSlot.innerHTML = `
          <div class="import-media-preview">
            <div style="flex:1;min-width:0;">
              <label class="form-label" for="import-raw-text">Extracted Text from PDF</label>
              <textarea id="import-raw-text" class="form-control" rows="4" readonly>${escapeHTML(extractedText || 'No readable text detected — edit form fields manually.')}</textarea>
            </div>
          </div>
        `;
        return;
      }

      setStatus('Unsupported file type. Please choose Excel (.xlsx, .xls, .csv), Picture (.png, .jpg, .webp), or PDF (.pdf).');
    } catch (err) {
      setStatus(`Import failed: ${err?.message || 'Unable to read file.'}`);
    }
  };

  document.getElementById('btn-sample-excel')?.addEventListener('click', () => {
    downloadSampleExcelTemplate();
    showToast('Downloaded sample Excel template.');
  });

  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleSelectedFile(file);
  });

  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone?.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer?.files?.[0];
    if (file) handleSelectedFile(file);
  });
}

export function openBuildingFormModal(db, existingBuilding, onSaved) {
  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);
  const isEdit = Boolean(existingBuilding);
  const b = existingBuilding || getDefaultBuildingDraft();

  openModal({
    title: isEdit ? `Edit Building — ${b.id}` : 'Add New Building Record',
    large: true,
    bodyHTML: buildBuildingFormHTML(b, isEdit, taluks),
    onMount: (close) => {
      bindBuildingFormEvents(db, existingBuilding, isEdit, () => {
        close();
        if (typeof onSaved === 'function') onSaved();
      });
    }
  });
}

export function openMarkRenovatedModal(db, building, onSaved) {
  const today = getTodayISO();
  const suggestedNext = addDaysISO(today, 365 * 3);
  const currentIdx = RENOVATION_WORK_ITEMS.indexOf(building.nextRenovationItem);
  const nextSuggestedWork = RENOVATION_WORK_ITEMS[(currentIdx + 1) % RENOVATION_WORK_ITEMS.length];

  openModal({
    title: `Complete Renovation — ${building.id}`,
    bodyHTML: `
      <p style="margin-top:0;">
        <strong>${escapeHTML(building.name)}</strong> (${escapeHTML(building.category)})<br />
        Completed Work: ${escapeHTML(building.nextRenovationItem || 'General Renovation')}
      </p>
      <form id="mark-renovated-form">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="mr-completed-date">Last Renovation Date (Completed) <span class="req">*</span></label>
            <input type="date" class="form-control" id="mr-completed-date" value="${today}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="mr-next-date">Next Renovation Date <span class="req">*</span></label>
            <input type="date" class="form-control" id="mr-next-date" value="${suggestedNext}" required />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="mr-next-item">What to Renovate Next <span class="req">*</span></label>
            <input type="text" class="form-control" id="mr-next-item" list="mr-items-list" value="${escapeHTML(nextSuggestedWork)}" required />
            <datalist id="mr-items-list">
              ${RENOVATION_WORK_ITEMS.map((item) => `<option value="${escapeHTML(item)}"></option>`).join('')}
            </datalist>
          </div>
        </div>
        <div class="modal-footer" style="padding: 16px 0 0; margin-top: 16px;">
          <button type="submit" class="btn btn-primary">Save Renovation Record</button>
        </div>
      </form>
    `,
    onMount: (close) => {
      document.getElementById('mark-renovated-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const completedDate = document.getElementById('mr-completed-date').value;
        const nextDate = document.getElementById('mr-next-date').value;
        const nextItem = document.getElementById('mr-next-item').value.trim();
        const completedWork = building.nextRenovationItem || 'General Renovation';

        const existingHistory = getBuildingRenovationHistory(building);
        building.renovationHistory = [
          {
            date: completedDate,
            workDone: completedWork,
            agency: 'TN PWD Buildings Wing',
            remarks: `Completed on ${completedDate}.`
          },
          ...existingHistory
        ];

        building.lastRenovationDate = completedDate;
        building.nextRenovationDate = nextDate;
        delete building.renovationDate;
        building.nextRenovationItem = nextItem;
        building.remarks = `Last renovated on ${completedDate}. Next: ${nextItem}.`;

        saveDB(db);
        close();
        showToast(`Renovation logged for ${building.id}. Next due ${formatDisplayDate(nextDate)}.`);
        if (typeof onSaved === 'function') onSaved();
      });
    }
  });
}

let activeDetailMap = null;

export function renderBuildingDetailsPage(container, db, buildingId, onBack, onUpdated) {
  if (activeDetailMap) {
    activeDetailMap.remove();
    activeDetailMap = null;
  }

  const building = db.buildings.find((x) => x.id === buildingId);
  if (!building) {
    container.innerHTML = `
      <div class="card">
        <div style="padding: 28px; text-align: center;">
          <p>Building record not found.</p>
          <button type="button" class="btn btn-primary" id="bd-back-btn">Back</button>
        </div>
      </div>
    `;
    document.getElementById('bd-back-btn')?.addEventListener('click', () => onBack?.());
    return;
  }

  const today = getTodayISO();
  const reminderDays = db.settings?.reminderDays ?? 30;
  const status = getBuildingRenovationStatus(building, today, reminderDays);
  const [lat, lng] = getBuildingCoordinates(building);
  const history = getBuildingRenovationHistory(building);

  container.innerHTML = `
    <div class="page-header">
      <div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
          <code>${escapeHTML(building.id)}</code>
          ${renderBadge(status)}
        </div>
        <h1 class="page-title">${escapeHTML(building.name)}</h1>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" id="bd-back-btn">
          <i data-lucide="arrow-left" style="width:15px;height:15px;"></i> Back
        </button>
        <button type="button" class="btn btn-secondary" id="bd-edit-btn">Edit</button>
        ${
          building.demolitionDate
            ? ''
            : '<button type="button" class="btn btn-primary" id="bd-ren-btn">Mark Renovated</button>'
        }
      </div>
    </div>

    <div class="card" style="margin-bottom: 18px;">
      <div class="card-header">
        <div>
          <h2 class="card-title">Building Details</h2>
        </div>
      </div>
      <div style="padding: 18px 24px;">
        <div class="detail-info-grid">
          <div class="detail-info-item">
            <span class="detail-info-label">Category</span>
            <strong>${escapeHTML(building.category)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Taluk &amp; Location</span>
            <strong>${escapeHTML(building.taluk)}${building.village && building.village !== building.taluk ? `, ${escapeHTML(building.village)}` : ''}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Department</span>
            <strong>${escapeHTML(building.department)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Construction Date</span>
            <strong>${formatDisplayDate(building.constructionDate)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Last Renovation Date</span>
            <strong>${formatDisplayDate(building.lastRenovationDate)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Next Renovation Date</span>
            <strong>${formatDisplayDate(building.nextRenovationDate)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Demolition Date</span>
            <strong>${formatDisplayDate(building.demolitionDate)}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">What to Renovate Next</span>
            <strong>${escapeHTML(building.nextRenovationItem || '—')}</strong>
          </div>
          <div class="detail-info-item">
            <span class="detail-info-label">Remarks</span>
            <strong>${escapeHTML(building.remarks || '—')}</strong>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2-cols">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Location on Map</h2>
          </div>
          <a
            href="https://www.google.com/maps?q=${lat},${lng}"
            target="_blank"
            rel="noreferrer"
            class="btn btn-secondary btn-sm"
            style="text-decoration:none;"
          >
            Open in Maps
          </a>
        </div>
        <div style="padding: 16px 20px;">
          <div id="building-detail-map" class="detail-map-box"></div>
          <div class="cell-sub" style="margin-top: 8px;">
            Coordinates: ${lat}, ${lng} &bull; ${escapeHTML(building.taluk)} Taluk, Chengalpattu District
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Last Renovation List (${history.length})</h2>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Work Done</th>
                <th>Agency</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${
                history.length === 0
                  ? '<tr><td colspan="4" style="text-align:center;padding:24px;">No prior renovations recorded for this building.</td></tr>'
                  : history
                      .map(
                        (h) => `
                  <tr>
                    <td><strong>${formatDisplayDate(h.date)}</strong></td>
                    <td>${escapeHTML(h.workDone)}</td>
                    <td>${escapeHTML(h.agency || '—')}</td>
                    <td class="cell-sub">${escapeHTML(h.remarks || '—')}</td>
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

  const mapEl = document.getElementById('building-detail-map');
  if (mapEl) {
    activeDetailMap = L.map(mapEl).setView([lat, lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(activeDetailMap);

    const pinIcon = L.divIcon({
      className: 'wise-map-pin',
      html: '<span class="wise-map-pin-dot"></span>',
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    L.marker([lat, lng], { icon: pinIcon })
      .addTo(activeDetailMap)
      .bindPopup(
        `<strong>${escapeHTML(building.name)}</strong><br/>${escapeHTML(building.category)} &bull; ${escapeHTML(building.taluk)}`
      )
      .openPopup();
  }

  document.getElementById('bd-back-btn')?.addEventListener('click', () => {
    if (activeDetailMap) {
      activeDetailMap.remove();
      activeDetailMap = null;
    }
    onBack?.();
  });

  document.getElementById('bd-edit-btn')?.addEventListener('click', () => {
    openBuildingFormModal(db, building, () => onUpdated?.());
  });

  document.getElementById('bd-ren-btn')?.addEventListener('click', () => {
    openMarkRenovatedModal(db, building, () => onUpdated?.());
  });
}

export function renderBuildingsDatabase(container, db, initialFilter = {}, onDBChanged, onOpenAddPage, onViewBuilding) {
  const state = {
    search: initialFilter.search || '',
    category: initialFilter.category || 'ALL',
    status: initialFilter.status || 'ALL',
    dateField: initialFilter.dateField || 'nextRenovationDate',
    fromDate: initialFilter.fromDate || '',
    toDate: initialFilter.toDate || '',
    sortBy: initialFilter.sortBy || 'next-ren-asc',
    page: 1,
    pageSize: 50
  };

  const getFieldDate = (b, field) => {
    if (field === 'targetRenovationDate') return getTargetRenovationDate(b);
    return b[field] || '';
  };

  const getFilteredBuildings = () => {
    const today = getTodayISO();
    const reminderDays = db.settings?.reminderDays ?? 30;
    const q = state.search.trim().toLowerCase();

    const filtered = db.buildings.filter((b) => {
      if (state.category !== 'ALL' && b.category !== state.category) return false;

      const status = getBuildingRenovationStatus(b, today, reminderDays);
      if (state.status === 'DUE_ALERT') {
        if (!['Overdue', 'Due Today', 'Due Soon'].includes(status)) return false;
      } else if (state.status === 'DEMOLITION_ALL') {
        if (!b.demolitionDate) return false;
      } else if (state.status !== 'ALL' && status !== state.status) {
        return false;
      }

      if (state.fromDate || state.toDate) {
        const dVal = getFieldDate(b, state.dateField);
        if (!dVal) return false;
        if (state.fromDate && dVal < state.fromDate) return false;
        if (state.toDate && dVal > state.toDate) return false;
      }

      if (q) {
        const hay = `${b.id} ${b.name} ${b.category} ${b.taluk} ${b.department} ${b.nextRenovationItem}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const cmpDateAsc = (aStr, bStr) => {
      if (!aStr && !bStr) return 0;
      if (!aStr) return 1;
      if (!bStr) return -1;
      return aStr.localeCompare(bStr);
    };

    const cmpDateDesc = (aStr, bStr) => {
      if (!aStr && !bStr) return 0;
      if (!aStr) return 1;
      if (!bStr) return -1;
      return bStr.localeCompare(aStr);
    };

    filtered.sort((a, b) => {
      switch (state.sortBy) {
        case 'last-ren-desc':
          return cmpDateDesc(a.lastRenovationDate, b.lastRenovationDate);
        case 'demolition-asc':
          return cmpDateAsc(a.demolitionDate, b.demolitionDate);
        case 'construction-desc':
          return cmpDateDesc(a.constructionDate, b.constructionDate);
        case 'category-asc':
          return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
        case 'name-asc':
          return a.name.localeCompare(b.name);
        case 'next-ren-asc':
        default:
          return cmpDateAsc(getTargetRenovationDate(a), getTargetRenovationDate(b));
      }
    });

    return filtered;
  };

  const draw = () => {
    const today = getTodayISO();
    const reminderDays = db.settings?.reminderDays ?? 30;
    const filtered = getFilteredBuildings();
    const total = filtered.length;
    const size = state.pageSize === 'ALL' ? Math.max(1, total) : Number(state.pageSize);
    const totalPages = Math.max(1, Math.ceil(total / size));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * size;
    const pageRows = filtered.slice(startIdx, startIdx + size);

    const catCounts = {};
    BUILDING_CATEGORIES.forEach((c) => {
      catCounts[c] = db.buildings.filter((b) => b.category === c).length;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Buildings Database (${db.buildings.length} Records)</h1>
        </div>
        <div class="header-actions">
          <button type="button" class="btn btn-secondary" id="btn-export-csv">
            <i data-lucide="download" style="width:15px;height:15px;"></i> Export CSV
          </button>
          <button type="button" class="btn btn-primary" id="btn-add-building">
            <i data-lucide="plus" style="width:15px;height:15px;"></i> Add Building
          </button>
        </div>
      </div>

      <!-- Category Quick Separation Pills -->
      <div class="category-pills-bar">
        <button type="button" class="cat-pill ${state.category === 'ALL' ? 'active' : ''}" data-cat="ALL">
          All (${db.buildings.length})
        </button>
        ${BUILDING_CATEGORIES.map(
          (c) => `
          <button type="button" class="cat-pill ${state.category === c ? 'active' : ''}" data-cat="${escapeHTML(c)}">
            ${escapeHTML(c)} (${catCounts[c]})
          </button>
        `
        ).join('')}
      </div>

      <!-- Filter Bar: Categories, Dates, Status, Search -->
      <div class="filter-bar">
        <div class="filter-field search-field">
          <label class="filter-label" for="flt-search">Search</label>
          <input
            type="text"
            id="flt-search"
            class="form-control"
            placeholder="ID, building name, taluk, or renovation item..."
            value="${escapeHTML(state.search)}"
          />
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-cat">Category</label>
          <select id="flt-cat" class="form-control">
            <option value="ALL">All Categories</option>
            ${BUILDING_CATEGORIES.map(
              (c) => `<option value="${escapeHTML(c)}" ${state.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`
            ).join('')}
          </select>
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-status">Status</label>
          <select id="flt-status" class="form-control">
            <option value="ALL" ${state.status === 'ALL' ? 'selected' : ''}>All Statuses</option>
            <option value="DUE_ALERT" ${state.status === 'DUE_ALERT' ? 'selected' : ''}>Needs Attention (Overdue + Due Soon)</option>
            <option value="Overdue" ${state.status === 'Overdue' ? 'selected' : ''}>Overdue</option>
            <option value="Due Today" ${state.status === 'Due Today' ? 'selected' : ''}>Due Today</option>
            <option value="Due Soon" ${state.status === 'Due Soon' ? 'selected' : ''}>Due Soon (Next 30 Days)</option>
            <option value="Upcoming" ${state.status === 'Upcoming' ? 'selected' : ''}>Upcoming</option>
            <option value="DEMOLITION_ALL" ${state.status === 'DEMOLITION_ALL' ? 'selected' : ''}>All Demolition Records</option>
            <option value="Demolition Scheduled" ${state.status === 'Demolition Scheduled' ? 'selected' : ''}>Demolition Scheduled</option>
            <option value="Demolished" ${state.status === 'Demolished' ? 'selected' : ''}>Demolished</option>
          </select>
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-date-field">Date Type</label>
          <select id="flt-date-field" class="form-control">
            <option value="nextRenovationDate" ${state.dateField === 'nextRenovationDate' ? 'selected' : ''}>Next Renovation Date</option>
            <option value="lastRenovationDate" ${state.dateField === 'lastRenovationDate' ? 'selected' : ''}>Last Renovation Date</option>
            <option value="demolitionDate" ${state.dateField === 'demolitionDate' ? 'selected' : ''}>Demolition Date</option>
            <option value="constructionDate" ${state.dateField === 'constructionDate' ? 'selected' : ''}>Construction Date</option>
          </select>
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-from">From Date</label>
          <input type="date" id="flt-from" class="form-control" value="${escapeHTML(state.fromDate)}" />
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-to">To Date</label>
          <input type="date" id="flt-to" class="form-control" value="${escapeHTML(state.toDate)}" />
        </div>

        <div class="filter-field">
          <label class="filter-label" for="flt-sort">Sort By</label>
          <select id="flt-sort" class="form-control">
            <option value="next-ren-asc" ${state.sortBy === 'next-ren-asc' ? 'selected' : ''}>Next Renovation (Soonest)</option>
            <option value="last-ren-desc" ${state.sortBy === 'last-ren-desc' ? 'selected' : ''}>Last Renovation (Latest)</option>
            <option value="demolition-asc" ${state.sortBy === 'demolition-asc' ? 'selected' : ''}>Demolition Date</option>
            <option value="construction-desc" ${state.sortBy === 'construction-desc' ? 'selected' : ''}>Construction Date (Newest)</option>
            <option value="category-asc" ${state.sortBy === 'category-asc' ? 'selected' : ''}>Category (A-Z)</option>
            <option value="name-asc" ${state.sortBy === 'name-asc' ? 'selected' : ''}>Building Name (A-Z)</option>
          </select>
        </div>

        <div class="filter-field" style="justify-content:flex-end;">
          <label class="filter-label">&nbsp;</label>
          <button type="button" class="btn btn-secondary" id="btn-reset-filters">Reset Filters</button>
        </div>
      </div>

      <!-- Database Table -->
      <div class="card">
        <div class="card-header">
          <div>
            <span class="card-title">Showing ${pageRows.length} of ${total} matching buildings</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <label for="pg-size" style="font-size:12px;">Rows:</label>
            <select id="pg-size" class="form-control" style="width:auto;padding:4px 8px;font-size:12px;">
              <option value="25" ${String(state.pageSize) === '25' ? 'selected' : ''}>25</option>
              <option value="50" ${String(state.pageSize) === '50' ? 'selected' : ''}>50</option>
              <option value="100" ${String(state.pageSize) === '100' ? 'selected' : ''}>100</option>
              <option value="ALL" ${String(state.pageSize) === 'ALL' ? 'selected' : ''}>All (${total})</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Building</th>
                <th>Category</th>
                <th>Construction Date</th>
                <th>Last Renovation</th>
                <th>Next Renovation</th>
                <th>Demolition Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${
                pageRows.length === 0
                  ? '<tr><td colspan="7" style="text-align:center;padding:28px;">No buildings match the selected filters.</td></tr>'
                  : pageRows
                      .map(
                        (b) => `
                          <tr>
                            <td>
                              <button type="button" class="building-link-btn" data-view-id="${escapeHTML(b.id)}">
                                <strong>${escapeHTML(b.id)}</strong>
                                <div>${escapeHTML(b.name)}</div>
                              </button>
                              <div class="cell-sub">${escapeHTML(b.taluk)} &bull; ${escapeHTML(b.department)}</div>
                            </td>
                            <td>${escapeHTML(b.category)}</td>
                            <td>${formatDisplayDate(b.constructionDate)}</td>
                            <td>${formatDisplayDate(b.lastRenovationDate)}</td>
                            <td><strong>${formatDisplayDate(b.nextRenovationDate)}</strong></td>
                            <td>${formatDisplayDate(b.demolitionDate)}</td>
                            <td>
                              <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm btn-edit-b" data-id="${escapeHTML(b.id)}">Edit</button>
                                ${
                                  b.demolitionDate
                                    ? ''
                                    : `<button type="button" class="btn btn-primary btn-sm btn-ren-b" data-id="${escapeHTML(b.id)}">Renovated</button>`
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

        <div class="card-footer pagination-bar">
          <span>Page ${state.page} of ${totalPages}</span>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" id="pg-prev" ${state.page <= 1 ? 'disabled' : ''}>Previous</button>
            <button type="button" class="btn btn-secondary btn-sm" id="pg-next" ${state.page >= totalPages ? 'disabled' : ''}>Next</button>
          </div>
        </div>
      </div>
    `;

    refreshIcons();

    // Events
    container.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-cat') || 'ALL';
        state.page = 1;
        draw();
      });
    });

    document.getElementById('flt-search')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      state.page = 1;
      draw();
      const input = document.getElementById('flt-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });

    document.getElementById('flt-cat')?.addEventListener('change', (e) => {
      state.category = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('flt-status')?.addEventListener('change', (e) => {
      state.status = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('flt-date-field')?.addEventListener('change', (e) => {
      state.dateField = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('flt-from')?.addEventListener('change', (e) => {
      state.fromDate = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('flt-to')?.addEventListener('change', (e) => {
      state.toDate = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('flt-sort')?.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
      state.search = '';
      state.category = 'ALL';
      state.status = 'ALL';
      state.dateField = 'nextRenovationDate';
      state.fromDate = '';
      state.toDate = '';
      state.sortBy = 'next-ren-asc';
      state.page = 1;
      draw();
    });

    document.getElementById('pg-size')?.addEventListener('change', (e) => {
      state.pageSize = e.target.value;
      state.page = 1;
      draw();
    });

    document.getElementById('pg-prev')?.addEventListener('click', () => {
      if (state.page > 1) {
        state.page -= 1;
        draw();
      }
    });

    document.getElementById('pg-next')?.addEventListener('click', () => {
      if (state.page < totalPages) {
        state.page += 1;
        draw();
      }
    });

    document.getElementById('btn-export-csv')?.addEventListener('click', () => {
      exportBuildingsToCSV(filtered, `buildings-database-${today}.csv`);
      showToast(`Exported ${filtered.length} records to CSV.`);
    });

    document.getElementById('btn-add-building')?.addEventListener('click', () => {
      if (typeof onOpenAddPage === 'function') {
        onOpenAddPage();
        return;
      }
      openBuildingFormModal(db, null, () => {
        if (typeof onDBChanged === 'function') onDBChanged();
        draw();
      });
    });

    container.querySelectorAll('.building-link-btn[data-view-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-view-id');
        if (id && typeof onViewBuilding === 'function') {
          onViewBuilding(id);
        }
      });
    });

    container.querySelectorAll('.btn-edit-b').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = db.buildings.find((x) => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        openBuildingFormModal(db, b, () => {
          if (typeof onDBChanged === 'function') onDBChanged();
          draw();
        });
      });
    });

    container.querySelectorAll('.btn-ren-b').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = db.buildings.find((x) => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        openMarkRenovatedModal(db, b, () => {
          if (typeof onDBChanged === 'function') onDBChanged();
          draw();
        });
      });
    });
  };

  draw();
}
