import tnEmblem from '../assets/images/tn-emblem.svg';
import { getActiveDistrict } from './config.js';
import { escapeHTML, openModal, refreshIcons, showToast } from './ui.js';

const AUTH_SESSION_KEY = 'tn_smartgov_auth_session_v2';
const REMEMBER_USER_KEY = 'tn_smartgov_remembered_username';

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(AUTH_SESSION_KEY);
    return;
  }
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
}

export function logoutUser(onLoggedOut) {
  setCurrentUser(null);
  showToast('Logged out of TN SmartGov portal.');
  if (typeof onLoggedOut === 'function') onLoggedOut();
}

export function authenticateUser(usernameInput, passwordInput, users) {
  const normalized = (usernameInput || '').trim().toLowerCase();
  const found = users.find(
    (u) =>
      (u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized) &&
      u.password === passwordInput
  );
  if (!found) {
    return { ok: false, error: 'Invalid username or password. Please verify or use a demo account.' };
  }
  if (found.active === false) {
    return { ok: false, error: 'This demo account is currently deactivated in User Management.' };
  }
  return { ok: true, user: found };
}

export function renderLoginPage(container, db, onLoginSuccess) {
  const dist = getActiveDistrict();
  const rememberedUsername = localStorage.getItem(REMEMBER_USER_KEY) || 'admin';

  container.innerHTML = `
    <div class="login-shell">
      <div class="login-top-strip">
        <span>
          <i data-lucide="landmark" style="width:15px;height:15px;color:#C6A45C;"></i>
          <strong>GOVERNMENT OF TAMIL NADU</strong> &nbsp;|&nbsp; ${escapeHTML(dist.name)} District, ${escapeHTML(dist.state)}, ${escapeHTML(dist.country)}
        </span>
        <span>Active District: <strong style="color:#C6A45C;">${escapeHTML(dist.name)}</strong></span>
      </div>

      <main class="login-main">
        <!-- Left: Official Login Form -->
        <section class="login-card">
          <div class="login-card-header">
            <img src="${tnEmblem}" alt="Official Emblem of Tamil Nadu" class="login-emblem" width="72" height="78" />
            <div class="gov-heading">GOVERNMENT OF TAMIL NADU</div>
            <h1 class="portal-heading">TN SmartGov</h1>
            <p class="portal-subheading">Government Building Maintenance and Renovation Management System</p>
            <div style="margin-top:8px;display:inline-block;padding:3px 10px;border-radius:999px;background:#FBF7EE;border:1px solid #C6A45C;color:#17365D;font-size:11.5px;font-weight:700;">
              ${escapeHTML(dist.name)} District Portal
            </div>
          </div>

          <div class="login-form-body">
            <div id="login-error-slot"></div>

            <form id="login-form" novalidate>
              <div class="form-group" style="margin-bottom: 14px;">
                <label class="form-label" for="login-username">Username / Official ID <span class="req">*</span></label>
                <input
                  type="text"
                  id="login-username"
                  class="form-control"
                  value="${escapeHTML(rememberedUsername)}"
                  placeholder="e.g., admin or ee_district"
                  required
                />
              </div>

              <div class="form-group">
                <label class="form-label" for="login-password">Password <span class="req">*</span></label>
                <div class="password-wrap">
                  <input
                    type="password"
                    id="login-password"
                    class="form-control"
                    style="padding-right: 38px;"
                    value="Demo@123"
                    placeholder="Enter password"
                    required
                  />
                  <button type="button" class="password-toggle-btn" id="toggle-pwd-btn" title="Show/Hide Password" aria-label="Show or hide password">
                    <i data-lucide="eye" style="width:17px;height:17px;"></i>
                  </button>
                </div>
              </div>

              <div class="login-options-row">
                <label class="remember-label">
                  <input type="checkbox" id="remember-me-cb" checked />
                  Remember me
                </label>
                <a href="#forgot" id="forgot-pwd-link">Forgot password?</a>
              </div>

              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 10px 14px; font-size: 14px;">
                <i data-lucide="log-in" style="width:16px;height:16px;"></i>
                Sign In to ${escapeHTML(dist.name)} Portal
              </button>
            </form>
          </div>
        </section>

        <!-- Right: Demo Role Quick Accounts -->
        <section class="demo-accounts-panel">
          <div class="demo-accounts-header">
            <h2>${escapeHTML(dist.name)} District — Demo Accounts</h2>
            <p>Demonstration authentication only — click "Sign In" to enter any role (Password: <code>Demo@123</code>)</p>
          </div>

          <div class="demo-accounts-list">
            ${db.users
              .map(
                (u) => `
              <div class="demo-account-row">
                <div>
                  <div class="demo-role-title">${escapeHTML(u.role)}</div>
                  <div class="demo-role-meta">${escapeHTML(u.name)} — ${escapeHTML(u.designation)}</div>
                  <div class="demo-role-creds">Username: <code>${escapeHTML(u.username)}</code> | Sub-Division: ${escapeHTML(u.subdivision || dist.name)}</div>
                </div>
                <button type="button" class="btn btn-primary btn-sm demo-login-btn" data-username="${escapeHTML(u.username)}">
                  Sign In
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        </section>
      </main>

      <footer class="login-footer">
        <span>&copy; 2026 TN SmartGov — ${escapeHTML(dist.name)} District, ${escapeHTML(dist.state)}, ${escapeHTML(dist.country)}.</span>
        <span>Demonstration Prototype Only — Not an Official Government Service.</span>
      </footer>
    </div>
  `;

  refreshIcons();

  const pwdInput = document.getElementById('login-password');
  const toggleBtn = document.getElementById('toggle-pwd-btn');
  toggleBtn?.addEventListener('click', () => {
    const isHidden = pwdInput.type === 'password';
    pwdInput.type = isHidden ? 'text' : 'password';
    toggleBtn.innerHTML = `<i data-lucide="${isHidden ? 'eye-off' : 'eye'}" style="width:17px;height:17px;"></i>`;
    refreshIcons();
  });

  document.getElementById('forgot-pwd-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    openModal({
      title: 'Password Recovery (Demo Interface)',
      bodyHTML: `
        <p style="margin-top:0;color:var(--text-secondary);">
          For this local demonstration prototype (${escapeHTML(dist.name)} District), use username <code>admin</code> (or any role username shown) with password <code>Demo@123</code>.
        </p>
        <form id="forgot-demo-form">
          <div class="form-group" style="margin-bottom:14px;">
            <label class="form-label">Registered Official Username</label>
            <input type="text" class="form-control" id="forgot-input" placeholder="e.g., ae_subdiv1" required />
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">Send Demo Reset Notice</button>
          </div>
        </form>
      `,
      onMount: (close) => {
        document.getElementById('forgot-demo-form')?.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const val = document.getElementById('forgot-input').value.trim();
          close();
          showToast(`Demo reset notice simulated for "${val}". Default password is Demo@123.`, 'success');
        });
      }
    });
  });

  document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const remember = document.getElementById('remember-me-cb').checked;
    const errorSlot = document.getElementById('login-error-slot');

    const res = authenticateUser(username, password, db.users);
    if (!res.ok) {
      errorSlot.innerHTML = `<div class="login-error-box">${escapeHTML(res.error)}</div>`;
      return;
    }

    if (remember) localStorage.setItem(REMEMBER_USER_KEY, res.user.username);
    else localStorage.removeItem(REMEMBER_USER_KEY);

    setCurrentUser(res.user);
    showToast(`Signed in as ${res.user.name} (${res.user.role})`, 'success');
    onLoginSuccess(res.user);
  });

  container.querySelectorAll('.demo-login-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uname = btn.getAttribute('data-username');
      const res = authenticateUser(uname, 'Demo@123', db.users);
      if (res.ok) {
        localStorage.setItem(REMEMBER_USER_KEY, res.user.username);
        setCurrentUser(res.user);
        showToast(`Entered demo role: ${res.user.role}`, 'success');
        onLoginSuccess(res.user);
      }
    });
  });
}
