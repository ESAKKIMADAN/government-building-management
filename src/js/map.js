import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getActiveDistrict, getTalukList } from './config.js';
import { BUILDING_CATEGORIES, getBuildingStatus, getDistrictBuildings } from './data.js';
import { bindBreadcrumbEvents, escapeHTML, refreshIcons, renderBadge, renderBreadcrumbs } from './ui.js';

const STATUS_COLORS = {
  Overdue: '#DC2626',
  'Due Soon': '#D97706',
  Upcoming: '#245A85',
  Completed: '#059669'
};

let activeMap = null;

export function renderDistrictMap(container, db, navigate, onViewBuilding) {
  if (activeMap) {
    activeMap.remove();
    activeMap = null;
  }

  const dist = getActiveDistrict();
  const taluks = getTalukList(dist);

  let talukFilter = 'All';
  let catFilter = 'All';

  container.innerHTML = `
    ${renderBreadcrumbs([{ label: 'Dashboard', route: 'dashboard' }, { label: `${dist.name} District GIS Map` }])}

    <div class="page-header">
      <div>
        <h1 class="page-title">${escapeHTML(dist.name)} District — Building GIS Map</h1>
        <p class="page-subtitle">
          Interactive OpenStreetMap restricted to ${escapeHTML(dist.name)} District showing registered buildings &amp; lifecycle status (Sample Coordinates)
        </p>
      </div>
    </div>

    <div class="filter-bar" style="justify-content:space-between;">
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <select class="form-control" id="map-taluk-filter">
          <option value="All">All Taluks in ${escapeHTML(dist.name)}</option>
          ${taluks.map((t) => `<option value="${escapeHTML(t)}">${escapeHTML(t)}</option>`).join('')}
        </select>

        <select class="form-control" id="map-cat-filter">
          <option value="All">All Categories</option>
          ${BUILDING_CATEGORIES.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('')}
        </select>
      </div>

      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;align-items:center;">
        ${Object.entries(STATUS_COLORS)
          .map(
            ([label, hex]) => `
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <span style="width:11px;height:11px;border-radius:999px;background:${hex};display:inline-block;"></span>
            ${escapeHTML(label)}
          </span>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="grid-2-cols" style="grid-template-columns:1fr 320px;">
      <div class="card" style="overflow:hidden;">
        <div id="district-leaflet-map" style="width:100%;height:520px;z-index:1;"></div>
      </div>

      <div class="card" id="map-selected-panel" style="align-self:start;">
        <div class="card-header">
          <h3 class="card-title">${escapeHTML(dist.name)} District Summary</h3>
        </div>
        <div class="card-body" id="map-panel-body" style="font-size:13px;color:var(--text-secondary);">
          Click any marker on the ${escapeHTML(dist.name)} District map to inspect building details, structural condition, and lifecycle stage.
        </div>
      </div>
    </div>
  `;

  refreshIcons();
  bindBreadcrumbEvents(container, navigate);

  const mapEl = document.getElementById('district-leaflet-map');
  if (!mapEl) return;

  activeMap = L.map(mapEl, {
    center: dist.center,
    zoom: dist.zoom || 10,
    minZoom: 9,
    maxZoom: 16,
    maxBounds: dist.bounds
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(activeMap);

  const markerLayer = L.layerGroup().addTo(activeMap);

  const renderMarkers = () => {
    markerLayer.clearLayers();
    const buildings = getDistrictBuildings(db).filter((b) => {
      if (talukFilter !== 'All' && b.taluk !== talukFilter) return false;
      if (catFilter !== 'All' && b.category !== catFilter) return false;
      return true;
    });

    const pts = [];
    buildings.forEach((b) => {
      const lat = Number(b.lat);
      const lng = Number(b.lng);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const status = getBuildingStatus(b.id, db);
      const color = STATUS_COLORS[status] || '#245A85';

      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92
      });

      marker.bindPopup(`
        <div style="font-family:Inter,sans-serif;min-width:210px;">
          <div style="font-size:11px;color:#6E7E91;font-weight:700;">${escapeHTML(b.id)} &bull; ${escapeHTML(b.category)}</div>
          <div style="font-size:13px;font-weight:700;color:#17365D;margin:3px 0;">${escapeHTML(b.name)}</div>
          <div style="font-size:12px;">Taluk: <strong>${escapeHTML(b.taluk)}</strong> (${escapeHTML(b.village || '')})</div>
          <div style="font-size:12px;">Lifecycle: <strong>${escapeHTML(b.lifecycleStage)}</strong></div>
          <div style="font-size:12px;">Maint. Status: <strong style="color:${color};">${escapeHTML(status)}</strong></div>
        </div>
      `);

      marker.on('click', () => {
        const panel = document.getElementById('map-panel-body');
        if (!panel) return;
        panel.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div><strong>${escapeHTML(b.id)}</strong> ${renderBadge(status)}</div>
            <div style="font-weight:700;color:var(--navy-primary);">${escapeHTML(b.name)}</div>
            <div><strong>Lifecycle Stage:</strong> ${renderBadge(b.lifecycleStage)}</div>
            <div><strong>Condition:</strong> ${renderBadge(b.structuralCondition)}</div>
            <div><strong>Taluk / Village:</strong> ${escapeHTML(b.taluk)} / ${escapeHTML(b.village || '—')}</div>
            <div><strong>Department:</strong> ${escapeHTML(b.department)}</div>
            <div><strong>Engineer:</strong> ${escapeHTML(b.assignedEngineer)}</div>
            <button type="button" class="btn btn-primary btn-sm" id="map-open-details-btn" style="margin-top:6px;">
              Open 9-Tab Building Profile
            </button>
          </div>
        `;
        document.getElementById('map-open-details-btn')?.addEventListener('click', () => {
          onViewBuilding(b.id, 'overview');
        });
      });

      marker.addTo(markerLayer);
      pts.push([lat, lng]);
    });

    if (pts.length > 0 && (talukFilter !== 'All' || catFilter !== 'All')) {
      activeMap.fitBounds(pts, { padding: [35, 35], maxZoom: 13 });
    } else {
      activeMap.setView(dist.center, dist.zoom || 10);
    }
  };

  renderMarkers();

  document.getElementById('map-taluk-filter')?.addEventListener('change', (e) => {
    talukFilter = e.target.value;
    renderMarkers();
  });

  document.getElementById('map-cat-filter')?.addEventListener('change', (e) => {
    catFilter = e.target.value;
    renderMarkers();
  });
}
