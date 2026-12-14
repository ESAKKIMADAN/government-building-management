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
  Overdue: 'badge-urgent',
  'Due Today': 'badge-urgent',
  'Due Soon': 'badge-soon',
  Upcoming: 'badge-upcoming',
  'Demolition Scheduled': 'badge-demolished',
  Demolished: 'badge-demolished'
};

export function renderBadge(status) {
  const cls = BADGE_CLASS[status] || 'badge-upcoming';
  return `<span class="status-badge ${cls}">${escapeHTML(status || '—')}</span>`;
}

export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast';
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
          <button type="button" class="btn btn-secondary btn-sm" id="modal-close-btn" aria-label="Close modal">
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
