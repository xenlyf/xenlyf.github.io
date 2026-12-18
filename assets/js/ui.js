import { escapeHTML } from './data.js';

const paths = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6m-3 0v3m7.7 2.3 1.4-1.4"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3m-3 3h3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 5.2-5.3 2.3 2.3-5.3z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  'scan-search': '<path d="M4 8V5a1 1 0 0 1 1-1h3m8 0h3a1 1 0 0 1 1 1v3m0 8v3a1 1 0 0 1-1 1h-3m-8 0H5a1 1 0 0 1-1-1v-3"/><circle cx="10.8" cy="10.8" r="3.2"/><path d="m13.2 13.2 3 3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.8-.6a8 8 0 0 1-1.7 1l-.3 1.9h-2.8l-.3-1.9a8 8 0 0 1-1.7-1l-1.8.6-1.4-2.4 1.5-1.2a7 7 0 0 1 0-2l-1.5-1.2 1.4-2.4 1.8.6a8 8 0 0 1 1.7-1l.3-1.9h2.8l.3 1.9a8 8 0 0 1 1.7 1l1.8-.6 1.4 2.4-1.5 1.2a8 8 0 0 1 0 2Z" transform="translate(-1 -1)"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sidebar: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit: '<path d="m14 5 5 5M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  external: '<path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  zap: '<path d="m13 2-3 8h7l-6 12 1-9H5z"/>',
  flag: '<path d="M5 22V4m0 0c5-4 9 4 14 0v11c-5 4-9-4-14 0"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  bookOpen: '<path d="M2 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H2zM22 4h-7a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h7z"/>',
  graduationCap: '<path d="m2 10 10-5 10 5-10 5-10-5Z"/><path d="M6 12v5c3.5 2.5 8.5 2.5 12 0v-5M22 10v6"/>',
  circleHelp: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.1 1.9c-1.1.9-1.7 1.3-1.7 2.6M12 17h.01"/>',
  clipboardList: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
  moon: '<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
};

let modalReturnFocus = null;

export function icon(name, size = 18) {
  const body = paths[name] || paths.circle;
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function toast(message, type = 'success') {
  const host = document.getElementById('toast-region');
  if (!host) return;
  const node = document.createElement('div');
  node.className = `toast toast-${type}`;
  node.textContent = message;
  host.append(node);
  requestAnimationFrame(() => node.classList.add('visible'));
  setTimeout(() => {
    node.classList.remove('visible');
    setTimeout(() => node.remove(), 240);
  }, 2800);
}

function setModalBackgroundInert(inert) {
  const host = document.getElementById('overlay');
  const shell = host?.parentElement;
  if (shell) {
    for (const child of shell.children) {
      if (child !== host) child.inert = inert;
    }
  }
  document.body?.classList.toggle('modal-open', inert);
}

function handleModalKeydown(event) {
  const host = document.getElementById('overlay');
  const modal = host?.querySelector('.modal');
  if (!modal) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closeModal();
    return;
  }
  if (event.key !== 'Tab') return;
  const focusable = [...modal.querySelectorAll('a[href],button:not([disabled]),input:not([type="hidden"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);
  if (!focusable.length) {
    event.preventDefault();
    modal.focus({ preventScroll: true });
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
    event.preventDefault();
    last.focus({ preventScroll: true });
  } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
    event.preventDefault();
    first.focus({ preventScroll: true });
  }
}

export function openModal({ title, subtitle = '', content, submitLabel = 'Save', cancelLabel = 'Cancel', onSubmit, wide = false, destructive = false }) {
  const host = document.getElementById('overlay');
  if (!host) throw new Error('The dialog host is not available.');
  const replacingOpenModal = Boolean(host.querySelector('.modal'));
  if (!replacingOpenModal) {
    modalReturnFocus = document.activeElement;
    setModalBackgroundInert(true);
  }
  host.innerHTML = `
    <div class="modal-backdrop" data-close-modal>
      <section class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
        <div class="modal-head">
          <div><h2 id="modal-title">${escapeHTML(title)}</h2>${subtitle ? `<p>${escapeHTML(subtitle)}</p>` : ''}</div>
          <button class="icon-button" type="button" data-close-modal aria-label="Close">${icon('close')}</button>
        </div>
        <form id="modal-form" class="modal-body">${content}
          ${onSubmit ? `<div class="modal-actions"><button type="button" class="button button-quiet" data-close-modal>${escapeHTML(cancelLabel)}</button><button class="button ${destructive ? 'button-danger' : 'button-primary'}" type="submit">${escapeHTML(submitLabel)}</button></div>` : ''}
        </form>
      </section>
    </div>`;
  const form = document.getElementById('modal-form');
  if (onSubmit && form) form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await onSubmit(new FormData(form), form);
      if (result !== false) closeModal();
    } catch (error) {
      if (!error.xenlyfSaveNotified) toast(error.message || 'Something went wrong.', 'error');
      button.disabled = false;
    }
  });
  host.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', event => {
    if (event.target === el || el.tagName === 'BUTTON') closeModal();
  }));
  document.removeEventListener('keydown', handleModalKeydown);
  document.addEventListener('keydown', handleModalKeydown);
  const focusable = [...host.querySelectorAll('a[href],button:not([disabled]),input:not([type="hidden"]):not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true' && element.getClientRects().length > 0);
  (focusable[0] || host.querySelector('.modal'))?.focus({ preventScroll: true });
}

export function closeModal() {
  const host = document.getElementById('overlay');
  if (host) host.innerHTML = '';
  document.removeEventListener('keydown', handleModalKeydown);
  setModalBackgroundInert(false);
  const returnFocus = modalReturnFocus;
  modalReturnFocus = null;
  if (returnFocus?.isConnected && typeof returnFocus.focus === 'function') {
    returnFocus.focus({ preventScroll: true });
  }
}

export function field(label, name, value = '', type = 'text', options = {}) {
  const id = `field-${name}`;
  const required = options.required ? 'required' : '';
  const hint = options.hint ? `<small class="field-hint">${escapeHTML(options.hint)}</small>` : '';
  if (type === 'textarea') return `<label class="field" for="${id}"><span>${escapeHTML(label)}</span><textarea id="${id}" name="${name}" rows="${options.rows || 3}" placeholder="${escapeHTML(options.placeholder || '')}" ${required}>${escapeHTML(value)}</textarea>${hint}</label>`;
  if (type === 'select') {
    const opts = (options.options || []).map(o => `<option value="${escapeHTML(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${escapeHTML(o.label)}</option>`).join('');
    return `<label class="field" for="${id}"><span>${escapeHTML(label)}</span><select id="${id}" name="${name}" ${required}>${opts}</select>${hint}</label>`;
  }
  if (type === 'checkbox') return `<label class="checkbox-field"><input type="checkbox" name="${name}" ${value ? 'checked' : ''}><span>${escapeHTML(label)}</span></label>${hint}`;
  return `<label class="field" for="${id}"><span>${escapeHTML(label)}</span><input id="${id}" name="${name}" type="${type}" value="${escapeHTML(value)}" placeholder="${escapeHTML(options.placeholder || '')}" ${options.min !== undefined ? `min="${options.min}"` : ''} ${options.max !== undefined ? `max="${options.max}"` : ''} ${options.step !== undefined ? `step="${options.step}"` : ''} ${required}>${hint}</label>`;
}

export function selectOptions(items, valueKey = 'id', labelKey = 'name', placeholder = 'Choose…') {
  return [{ value: '', label: placeholder }, ...items.map(item => ({ value: item[valueKey], label: item[labelKey] }))];
}

export function confirmDialog({ title, message, confirmLabel = 'Continue', destructive = false, onConfirm }) {
  openModal({
    title,
    content: `<p class="confirm-copy">${escapeHTML(message)}</p>`,
    submitLabel: confirmLabel,
    destructive,
    onSubmit: async () => { await onConfirm(); return true; },
  });
}

export function emptyState(title, description, action = '') {
  return `<div class="empty-state"><div class="empty-mark">${icon('compass', 23)}</div><h3>${escapeHTML(title)}</h3><p>${escapeHTML(description)}</p>${action}</div>`;
}

export function progressBar(value, color = '') {
  return `<div class="progress-track"><span class="progress-fill ${color}" style="width:${Math.max(0, Math.min(100, value))}%"></span></div>`;
}

export function button(label, action, variant = 'secondary', iconName = '') {
  return `<button class="button button-${variant}" data-action="${escapeHTML(action)}">${iconName ? icon(iconName, 16) : ''}${escapeHTML(label)}</button>`;
}

export function actionButton(label, action, iconName = 'plus', cls = 'button-secondary') {
  return `<button class="button ${cls}" data-action="${escapeHTML(action)}">${icon(iconName, 16)}${escapeHTML(label)}</button>`;
}
