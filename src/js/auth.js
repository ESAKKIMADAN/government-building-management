import tnLogo from '../assets/images/tn-logo.webp';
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
  showToast('Logged out.');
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
    return { ok: false, error: 'Invalid username or password.' };
  }
  if (found.active === false) {
    return { ok: false, error: 'This account is deactivated.' };
  }
  return { ok: true, user: found };
}

export function renderLoginPage(container, db, onLoginSuccess) {
  const dist = getActiveDistrict();
  const storedUsername = localStorage.getItem(REMEMBER_USER_KEY);
  const rememberedUsername =
    db.users.some((u) => u.username === storedUsername) ? storedUsername : db.users[0]?.username || 'admin';

  container.innerHTML = `
    <div class="login-shell">
      <div class="login-top-strip">
        <span><strong>GOVERNMENT OF TAMIL NADU</strong> &nbsp;|&nbsp; ${escapeHTML(dist.name)} District</span>
      </div>

      <main class="login-main">
        <div class="login-hero-heading">
          <h1>${escapeHTML(dist.name)} Building Management</h1>
          <p>Renovation tracking, demolition dates, and instant admin alerts.</p>
        </div>

        <section class="login-card">
          <div class="login-card-header">
            <img src="${tnLogo}" alt="Tamil Nadu Government Logo" class="login-tn-logo" width="64" height="64" />
            <div class="gov-heading">Government of Tamil Nadu</div>
            <p class="portal-subheading">Admin Portal Sign In</p>
          </div>

          <div class="login-form-body">
            <div id="login-error-slot"></div>

            <form id="login-form" novalidate>
              <div class="form-group" style="margin-bottom: 14px;">
                <label class="form-label" for="login-username">Admin Username <span class="req">*</span></label>
                <input
                  type="text"
                  id="login-username"
                  class="form-control"
                  value="${escapeHTML(rememberedUsername)}"
                  placeholder="e.g., admin"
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
                Sign In as Admin
              </button>
            </form>

            <div class="login-demo-hint">
              Admin Login: <code>admin</code> &nbsp;|&nbsp; Password: <code>Demo@123</code>
            </div>
          </div>
        </section>
      </main>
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
      title: 'Admin Credentials',
      bodyHTML: `
        <p style="margin-top:0;">
          Use username <code>admin</code> and password <code>Demo@123</code> to sign in.
        </p>
      `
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
    onLoginSuccess(res.user);
  });
}
