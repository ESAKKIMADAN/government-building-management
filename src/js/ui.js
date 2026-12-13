import { createIcons, icons } from 'lucide';

export function refreshIcons() {
  createIcons({ icons, nameAttr: 'data-lucide', attrs: { 'stroke-width': 1.85 } });
}

export function escapeHTML(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const BADGE_CLASS = {
  // Maintenance & Work Order
  Completed: 'badge-success',
  Verified: 'badge-success',
  Active: 'badge-success',
  'Final Bill Cleared (Demo)': 'badge-success',
  Scheduled: 'badge-info',

  'Due Soon': 'badge-warning',
  'Under Review': 'badge-warning',
  Assigned: 'badge-warning',
  'Partial Certified (Demo)': 'badge-warning',

  Overdue: 'badge-danger',
  Rejected: 'badge-danger',

  Upcoming: 'badge-info',
  Submitted: 'badge-info',
  Approved: 'badge-info',
  'Work in Progress': 'badge-info',
  'Budget Approved': 'badge-info',

  // Structural Conditions & Priorities
  Good: 'badge-success',
  Satisfactory: 'badge-info',
  'Needs Maintenance': 'badge-warning',
  'Major Repair Required': 'badge-danger',
  'Critical – Further Assessment Required': 'badge-danger',
  Low: 'badge-neutral',
  Medium: 'badge-warning',
  High: 'badge-danger',
  Critical: 'badge-danger',

  // Lifecycle Stages
  'Newly Constructed': 'badge-success',
  'In Service': 'badge-info',
  'Routine Maintenance': 'badge-info',
  'Major Renovation': 'badge-warning',
  'Structural Assessment Required': 'badge-warning',
  'End-of-Life Review': 'badge-warning',
  'Demolition Recommended': 'badge-danger',
  'Demolition Approval Pending': 'badge-danger',
  Demolished: 'badge-neutral',
  'Reconstruction In Progress': 'badge-info',
  'Reconstruction Completed': 'badge-success',

  // Demolition & Reconstruction
  'Approval Pending': 'badge-warning',
  'Pending Review': 'badge-warning',
  'Approved for Demolition': 'badge-danger',
  'In Progress': 'badge-info',
  'Tender Floated': 'badge-warning',
  'Work Awarded': 'badge-info',
  'Estimate Prepared': 'badge-neutral',
  'Within Service Life': 'badge-success',
  'Approaching Limit': 'badge-warning',
  'Critical Limit': 'badge-danger',
  None: 'badge-neutral',
  'Not Required': 'badge-neutral'
};

export function renderBadge(status) {
  const cls = BADGE_CLASS[status] || 'badge-neutral';
  return `<span class="status-badge ${cls}">${escapeHTML(status || '—')}</span>`;
}

export function renderBreadcrumbs(items = []) {
  return `
    <nav class="breadcrumbs no-print" aria-label="Breadcrumb">
      ${items
        .map((item, idx) => {
          const isLast = idx === items.length - 1;
          if (isLast || !item.route) {
            return `<span>${escapeHTML(item.label)}</span>`;
          }
          return `<button type="button" class="breadcrumb-link" data-bc-route="${escapeHTML(item.route)}">${escapeHTML(item.label)}</button><span>/</span>`;
        })
        .join('')}
    </nav>
  `;
}

export function bindBreadcrumbEvents(container, navigate) {
  container.querySelectorAll('.breadcrumb-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = btn.getAttribute('data-bc-route');
      if (r) navigate(r);
    });
  });
}

export function showToast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
  el.innerHTML = `<span>${escapeHTML(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3600);
}

export function openModal({ title, bodyHTML, large = false, onMount }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" id="active-modal-backdrop">
      <div class="modal-box ${large ? 'modal-lg' : ''}" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h3>${escapeHTML(title)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="modal-close-btn">
            <i data-lucide="x" style="width:16px;height:16px;"></i>
          </button>
        </div>
        <div class="modal-body">${bodyHTML}</div>
      </div>
    </div>
  `;
  refreshIcons();

  const close = () => {
    root.innerHTML = '';
  };

  document.getElementById('modal-close-btn')?.addEventListener('click', close);
  document.getElementById('active-modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'active-modal-backdrop') close();
  });

  if (typeof onMount === 'function') {
    onMount(close);
  }
  return close;
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}
