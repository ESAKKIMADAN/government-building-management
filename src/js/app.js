import '../css/style.css';
import '../css/login.css';
import '../css/dashboard.css';
import tnEmblem from '../assets/images/tn-emblem.svg';
import { getCurrentUser, logoutUser, renderLoginPage } from './auth.js';
import { renderBuildingDetailsPage } from './buildings.js';
import { getActiveDistrict } from './config.js';
import { buildNotifications, renderDashboard } from './dashboard.js';
import { formatDisplayDate, loadDB } from './data.js';
import {
  renderBuildingsHub,
  renderMaintenanceHub,
  renderProjectsHub,
  renderReportsAdminHub,
  renderRequestsHub
} from './hubs.js';
import { escapeHTML, refreshIcons } from './ui.js';

/**
 * STRICTLY SIX flat main navigation items in the left sidebar.
 * No expandable submenus, no nested links, no arrows.
 */
const SIDEBAR_MODULES = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
  { id: 'buildings-hub', label: 'Buildings & Lifecycle', icon: 'building-2' },
  { id: 'maintenance-hub', label: 'Maintenance & Inspections', icon: 'calendar-clock' },
  { id: 'projects-hub', label: 'Projects & Works', icon: 'hard-hat' },
  { id: 'requests-hub', label: 'Requests & Approvals', icon: 'check-square' },
  { id: 'admin-hub', label: 'Reports & Administration', icon: 'bar-chart-3' }
];

// Maps internal route names (from KPI cards, buttons, breadcrumbs, notifications) -> { module, tab }
const ROUTE_TO_HUB = {
  dashboard: { module: 'dashboard', tab: null },

  buildings: { module: 'buildings-hub', tab: 'registry' },
  'building-register': { module: 'buildings-hub', tab: 'register' },
  lifecycle: { module: 'buildings-hub', tab: 'lifecycle' },
  'district-map': { module: 'buildings-hub', tab: 'map' },

  maintenance: { module: 'maintenance-hub', tab: 'scheduling' },
  upcoming: { module: 'maintenance-hub', tab: 'upcoming' },
  overdue: { module: 'maintenance-hub', tab: 'overdue' },
  inspections: { module: 'maintenance-hub', tab: 'inspections' },

  'work-progress': { module: 'projects-hub', tab: 'renovation' },
  demolition: { module: 'projects-hub', tab: 'demolition' },
  reconstruction: { module: 'projects-hub', tab: 'reconstruction' },
  contractors: { module: 'projects-hub', tab: 'contractors' },
  budget: { module: 'projects-hub', tab: 'budget' },

  complaints: { module: 'requests-hub', tab: 'complaints' },
  approvals: { module: 'requests-hub', tab: 'workflow' },

  reports: { module: 'admin-hub', tab: 'rep-buildings' },
  users: { module: 'admin-hub', tab: 'users' },
  settings: { module: 'admin-hub', tab: 'settings' }
};

let db = loadDB();
let activeModule = 'dashboard';
let moduleTabs = {
  'buildings-hub': 'registry',
  'maintenance-hub': 'scheduling',
  'projects-hub': 'renovation',
  'requests-hub': 'complaints',
  'admin-hub': 'rep-buildings'
};
let viewingBuildingId = null;
let viewingBuildingTab = 'overview';
let sidebarCollapsed = false;
let mobileSidebarOpen = false;

function openNotificationsDrawer(notifications, navigate) {
  const dist = getActiveDistrict();
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="notif-drawer-backdrop" id="notif-backdrop">
      <div class="notif-drawer">
        <div class="modal-header">
          <div style="display:flex;align-items:center;gap:8px;">
            <i data-lucide="bell" style="width:18px;height:18px;color:var(--navy-primary);"></i>
            <h3>${escapeHTML(dist.name)} Alerts (${notifications.length})</h3>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="notif-close-btn">
            <i data-lucide="x" style="width:16px;height:16px;"></i>
          </button>
        </div>
        <div style="padding:10px 14px;background:var(--bg-main);border-bottom:1px solid var(--border-light);font-size:12px;color:var(--text-secondary);">
          ${escapeHTML(dist.name)} District deadlines, structural alerts &amp; pending approvals.
        </div>
        <div style="flex:1;overflow-y:auto;">
          ${
            notifications.length === 0
              ? '<div style="padding:32px;text-align:center;color:var(--text-muted);">No active alerts.</div>'
              : notifications
                  .map(
                    (n) => `
                <div class="notif-item ${n.type}" data-route="${escapeHTML(n.route)}">
                  <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
                    <strong>${escapeHTML(n.category)}</strong>
                    <span>${formatDisplayDate(n.date)}</span>
                  </div>
                  <div style="font-weight:700;font-size:13px;margin:2px 0;">${escapeHTML(n.title)}</div>
                  <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHTML(n.message)}</div>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;
  refreshIcons();

  const close = () => {
    root.innerHTML = '';
  };

  document.getElementById('notif-close-btn')?.addEventListener('click', close);
  document.getElementById('notif-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'notif-backdrop') close();
  });
  root.querySelectorAll('.notif-item').forEach((item) => {
    item.addEventListener('click', () => {
      const targetRoute = item.getAttribute('data-route');
      close();
      if (targetRoute) navigate(targetRoute);
    });
  });
}

function renderAppShell(user) {
  const dist = getActiveDistrict();
  const appEl = document.getElementById('app');
  const notifications = buildNotifications(db);

  const initials = (user.name || 'TN')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  appEl.innerHTML = `
    <div class="app-shell">
      <div class="sidebar-overlay ${mobileSidebarOpen ? 'open' : ''}" id="sidebar-overlay"></div>

      <aside class="sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileSidebarOpen ? 'open' : ''}" id="app-sidebar">
        <div class="sidebar-brand">
          <img src="${tnEmblem}" alt="Tamil Nadu Emblem" class="sidebar-emblem" width="38" height="42" />
          <div class="sidebar-brand-text">
            <div class="sidebar-brand-title">TN SmartGov</div>
            <div class="sidebar-brand-sub">${escapeHTML(dist.name)} District</div>
          </div>
        </div>

        <nav class="sidebar-nav" aria-label="Primary Six-Module Navigation">
          ${SIDEBAR_MODULES.map(
            (mod) => `
            <button
              type="button"
              class="nav-item-btn ${activeModule === mod.id ? 'active' : ''}"
              data-module="${mod.id}"
              title="${escapeHTML(mod.label)}"
            >
              <i data-lucide="${mod.icon}" style="width:18px;height:18px;flex-shrink:0;"></i>
              <span class="nav-label">${escapeHTML(mod.label)}</span>
            </button>
          `
          ).join('')}
        </nav>
      </aside>

      <div class="main-wrapper ${sidebarCollapsed ? 'sidebar-collapsed' : ''}" id="main-wrapper">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="collapse-btn" id="desktop-collapse-btn" title="Collapse/Expand Sidebar" aria-label="Collapse Sidebar">
              <i data-lucide="${sidebarCollapsed ? 'panel-left-open' : 'panel-left-close'}" style="width:18px;height:18px;"></i>
            </button>
            <button type="button" class="mobile-toggle-btn" id="mobile-menu-toggle" aria-label="Toggle Menu">
              <i data-lucide="menu" style="width:20px;height:20px;"></i>
            </button>
            <div>
              <div class="topbar-portal-title">
                <span>GOVERNMENT OF TAMIL NADU &mdash; TN SmartGov</span>
                <span class="district-pill">${escapeHTML(dist.name)} District (${escapeHTML(dist.code)})</span>
              </div>
              <div class="topbar-portal-sub">${escapeHTML(db.settings?.departmentName || dist.divisionHeader)}</div>
            </div>
          </div>

          <div class="topbar-right">
            <button type="button" class="notif-btn" id="open-notif-btn" title="Notifications">
              <i data-lucide="bell" style="width:18px;height:18px;"></i>
              ${notifications.length > 0 ? `<span class="notif-badge">${notifications.length}</span>` : ''}
            </button>

            <div class="user-pill">
              <div class="user-badge-avatar">${escapeHTML(initials)}</div>
              <div class="user-pill-details">
                <div class="user-pill-name">${escapeHTML(user.name)} (<code>${escapeHTML(user.username)}</code>)</div>
                <div class="user-pill-role">${escapeHTML(user.role)} &bull; ${escapeHTML(user.subdivision || dist.name)}</div>
              </div>
            </div>

            <button type="button" class="btn btn-secondary btn-sm" id="topbar-logout-btn" title="Sign Out">
              <i data-lucide="log-out" style="width:15px;height:15px;"></i>
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main class="page-content">
          <div class="demo-strip no-print">
            <span>
              <strong>Demonstration Prototype Only:</strong> Not an official Tamil Nadu Government service. ${escapeHTML(db.settings?.portalNotice || '')}.
            </span>
            <span>Role: <strong>${escapeHTML(user.role)}</strong></span>
          </div>
          <div id="route-outlet"></div>
        </main>
      </div>
    </div>
  `;

  refreshIcons();

  const navigate = (routeOrModule) => {
    if (routeOrModule === 'logout') {
      logoutUser(() => renderApp());
      return;
    }
    viewingBuildingId = null;

    if (SIDEBAR_MODULES.some((m) => m.id === routeOrModule)) {
      activeModule = routeOrModule;
    } else if (ROUTE_TO_HUB[routeOrModule]) {
      const target = ROUTE_TO_HUB[routeOrModule];
      activeModule = target.module;
      if (target.tab) {
        moduleTabs[target.module] = target.tab;
      }
    } else {
      activeModule = 'dashboard';
    }

    mobileSidebarOpen = false;
    renderAppShell(user);
  };

  const setModuleTab = (modId, tabId) => {
    viewingBuildingId = null;
    activeModule = modId;
    moduleTabs[modId] = tabId;
    renderAppShell(user);
  };

  const viewBuilding = (buildingId, tab = 'overview') => {
    viewingBuildingId = buildingId;
    viewingBuildingTab = tab;
    activeModule = 'buildings-hub';
    mobileSidebarOpen = false;
    renderAppShell(user);
  };

  document.querySelectorAll('.nav-item-btn[data-module]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-module')));
  });

  document.getElementById('desktop-collapse-btn')?.addEventListener('click', () => {
    sidebarCollapsed = !sidebarCollapsed;
    renderAppShell(user);
  });

  document.getElementById('mobile-menu-toggle')?.addEventListener('click', () => {
    mobileSidebarOpen = !mobileSidebarOpen;
    document.getElementById('app-sidebar')?.classList.toggle('open', mobileSidebarOpen);
    document.getElementById('sidebar-overlay')?.classList.toggle('open', mobileSidebarOpen);
  });

  document.getElementById('sidebar-overlay')?.addEventListener('click', () => {
    mobileSidebarOpen = false;
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.remove('open');
  });

  document.getElementById('open-notif-btn')?.addEventListener('click', () => {
    openNotificationsDrawer(buildNotifications(db), navigate);
  });

  document.getElementById('topbar-logout-btn')?.addEventListener('click', () => {
    navigate('logout');
  });

  const outlet = document.getElementById('route-outlet');

  if (activeModule === 'buildings-hub' && viewingBuildingId) {
    renderBuildingDetailsPage(outlet, db, user, viewingBuildingId, viewingBuildingTab, navigate, viewBuilding);
  } else {
    switch (activeModule) {
      case 'buildings-hub':
        renderBuildingsHub(
          outlet,
          db,
          user,
          moduleTabs['buildings-hub'],
          (t) => setModuleTab('buildings-hub', t),
          navigate,
          viewBuilding
        );
        break;
      case 'maintenance-hub':
        renderMaintenanceHub(
          outlet,
          db,
          user,
          moduleTabs['maintenance-hub'],
          (t) => setModuleTab('maintenance-hub', t),
          navigate,
          viewBuilding
        );
        break;
      case 'projects-hub':
        renderProjectsHub(
          outlet,
          db,
          user,
          moduleTabs['projects-hub'],
          (t) => setModuleTab('projects-hub', t),
          navigate,
          viewBuilding
        );
        break;
      case 'requests-hub':
        renderRequestsHub(
          outlet,
          db,
          user,
          moduleTabs['requests-hub'],
          (t) => setModuleTab('requests-hub', t),
          navigate
        );
        break;
      case 'admin-hub':
        renderReportsAdminHub(
          outlet,
          db,
          user,
          moduleTabs['admin-hub'],
          (t) => setModuleTab('admin-hub', t),
          navigate,
          (freshDB) => {
            db = freshDB;
            renderAppShell(user);
          }
        );
        break;
      case 'dashboard':
      default:
        renderDashboard(outlet, db, navigate, viewBuilding);
    }
  }

  refreshIcons();
}

function renderApp() {
  const appEl = document.getElementById('app');
  const user = getCurrentUser();
  if (!user) {
    activeModule = 'dashboard';
    viewingBuildingId = null;
    renderLoginPage(appEl, db, (loggedInUser) => {
      renderAppShell(loggedInUser);
    });
    return;
  }
  renderAppShell(user);
}

renderApp();
