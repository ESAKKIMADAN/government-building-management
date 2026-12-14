import '../css/style.css';
import '../css/login.css';
import '../css/dashboard.css';
import tnLogo from '../assets/images/tn-logo.webp';
import { getCurrentUser, logoutUser, renderLoginPage, setCurrentUser } from './auth.js';
import { renderAddBuildingPage, renderBuildingDetailsPage, renderBuildingsDatabase } from './buildings.js';
import { renderDashboard } from './dashboard.js';
import { buildAdminNotifications, loadDB } from './data.js';
import { renderNotificationsPage } from './notifications.js';
import { escapeHTML, refreshIcons, showToast } from './ui.js';

let db = loadDB();
let activePage = 'dashboard';
let viewingBuildingId = null;
let databaseInitialFilter = {};
let sidebarExpanded = true;
let mobileSidebarOpen = false;

function buildSidebarItems(alertsCount) {
  return [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'layout-dashboard',
      page: 'dashboard'
    },
    {
      id: 'buildings',
      label: 'Buildings Database',
      icon: 'database',
      page: 'buildings',
      filter: {}
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'bell',
      page: 'notifications',
      badgeCount: alertsCount
    },
    {
      id: 'add-building',
      label: 'Add Building',
      icon: 'plus-circle',
      page: 'add-building'
    }
  ];
}

function renderAppShell(user) {
  const appEl = document.getElementById('app');
  const alerts = buildAdminNotifications(db);
  const items = buildSidebarItems(alerts.length);

  appEl.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <div class="app-header-brand">
          <button type="button" class="mobile-toggle-btn" id="mobile-menu-toggle" aria-label="Toggle Menu">
            <i data-lucide="menu" style="width:20px;height:20px;"></i>
          </button>
          <img src="${tnLogo}" alt="Tamil Nadu Government Logo" class="header-tn-logo" width="46" height="46" />
          <div>
            <div class="sidebar-brand-title">Chengalpattu</div>
            <div class="sidebar-brand-sub">Building Management</div>
          </div>
        </div>
      </header>

      <div class="sidebar-overlay ${mobileSidebarOpen ? 'open' : ''}" id="sidebar-overlay"></div>

      <aside
        class="gn-sidebar ${mobileSidebarOpen ? 'open' : ''}"
        id="app-sidebar"
        data-expanded="${sidebarExpanded}"
        aria-label="Floating navigation"
      >
        <div class="gn-sidebar-surface gn-material" aria-hidden="true"></div>

        <div class="gn-sidebar-brand">
          ${sidebarExpanded ? '<span class="gn-sidebar-heading">Navigation</span>' : ''}
          <button
            type="button"
            class="gn-sidebar-toggle-btn"
            id="sidebar-expand-toggle"
            aria-expanded="${sidebarExpanded}"
            aria-label="${sidebarExpanded ? 'Collapse navigation' : 'Expand navigation'}"
            title="${sidebarExpanded ? 'Collapse navigation' : 'Expand navigation'}"
          >
            <i data-lucide="${sidebarExpanded ? 'arrow-left-to-line' : 'arrow-right-from-line'}"></i>
          </button>
        </div>

        <div class="gn-sidebar-body" id="gn-sidebar-body">
          <div class="gn-sidebar-group">
            <ul>
              ${items
      .map(
        (item) => `
                <li>
                  <button
                    type="button"
                    class="gn-nav-link"
                    data-nav-id="${escapeHTML(item.id)}"
                    data-selected="${activePage === item.page}"
                    title="${escapeHTML(item.label)}"
                  >
                    <span class="gn-sidebar-icon" aria-hidden="true">
                      <i data-lucide="${item.icon}"></i>
                    </span>
                    <span class="gn-sidebar-label">${escapeHTML(item.label)}</span>
                    ${item.badgeCount > 0
            ? `<span class="gn-sidebar-count">${item.badgeCount}</span>`
            : ''
          }
                  </button>
                </li>
              `
      )
      .join('')}
            </ul>
          </div>
        </div>

        <div class="gn-sidebar-footer">
          <button
            type="button"
            class="gn-sidebar-logout"
            id="sidebar-logout-btn"
            title="Logout"
          >
            <span class="gn-sidebar-icon" aria-hidden="true"><i data-lucide="log-out"></i></span>
            <span class="gn-sidebar-label">Logout</span>
          </button>
        </div>
      </aside>

      <div class="main-wrapper ${sidebarExpanded ? '' : 'sidebar-collapsed'}" id="main-wrapper">
        <main class="page-content">
          <div id="route-outlet"></div>
        </main>
      </div>
    </div>
  `;

  refreshIcons();

  const openDatabaseWithFilter = (filter = {}) => {
    viewingBuildingId = null;
    activePage = 'buildings';
    databaseInitialFilter = filter;
    mobileSidebarOpen = false;
    renderAppShell(user);
  };

  const openAddBuildingPage = () => {
    viewingBuildingId = null;
    activePage = 'add-building';
    mobileSidebarOpen = false;
    renderAppShell(user);
  };

  const openBuildingDetails = (buildingId) => {
    viewingBuildingId = buildingId;
    mobileSidebarOpen = false;
    renderAppShell(user);
  };

  const navLookup = new Map(items.map((it) => [it.id, it]));

  appEl.querySelectorAll('.gn-nav-link[data-nav-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-nav-id');
      const item = navLookup.get(id);
      if (!item) return;

      mobileSidebarOpen = false;
      viewingBuildingId = null;
      activePage = item.page || 'dashboard';
      databaseInitialFilter = item.filter || {};
      renderAppShell(user);
    });
  });

  document.getElementById('sidebar-expand-toggle')?.addEventListener('click', () => {
    sidebarExpanded = !sidebarExpanded;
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

  document.getElementById('sidebar-logout-btn')?.addEventListener('click', () => {
    logoutUser(() => renderApp());
  });

  const outlet = document.getElementById('route-outlet');
  if (viewingBuildingId) {
    renderBuildingDetailsPage(
      outlet,
      db,
      viewingBuildingId,
      () => {
        viewingBuildingId = null;
        renderAppShell(user);
      },
      () => renderAppShell(user)
    );
  } else if (activePage === 'buildings') {
    renderBuildingsDatabase(outlet, db, databaseInitialFilter, () => renderAppShell(user), openAddBuildingPage, openBuildingDetails);
  } else if (activePage === 'notifications') {
    renderNotificationsPage(outlet, db, () => renderAppShell(user), openBuildingDetails);
  } else if (activePage === 'add-building') {
    renderAddBuildingPage(
      outlet,
      db,
      () => openDatabaseWithFilter({}),
      () => openDatabaseWithFilter({})
    );
  } else {
    renderDashboard(outlet, db, (f) => openDatabaseWithFilter(f), () => renderAppShell(user), openAddBuildingPage, openBuildingDetails);
  }
}

function renderApp() {
  const appEl = document.getElementById('app');
  const storedUser = getCurrentUser();
  const user = storedUser && db.users.find((u) => u.username === storedUser.username && u.active !== false);
  if (!user) {
    if (storedUser) setCurrentUser(null);
    activePage = 'dashboard';
    viewingBuildingId = null;
    renderLoginPage(appEl, db, (loggedInUser) => {
      const alerts = buildAdminNotifications(db);
      if (alerts.length > 0) {
        showToast(`Admin Alert: ${alerts.length} building(s) have renovation/demolition dates due.`);
      } else {
        showToast(`Signed in as ${loggedInUser.name}`);
      }
      renderAppShell(loggedInUser);
    });
    return;
  }
  renderAppShell(user);
}

renderApp();
