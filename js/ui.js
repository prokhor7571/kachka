export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const paths = {
  gym: '<path d="M2 12h20M6 6v12M18 6v12M3.5 9v6M20.5 9v6"/>',
  history: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  progress: '<path d="M3 20h18M4 15l5-5 4 3 7-8M15 5h5v5"/>',
  body: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7.5 10a6 6 0 0 1 9 0l-2.5 2h-4zM12 12l1-3"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  up: '<path d="M6 14l6-6 6 6"/>',
  down: '<path d="M6 10l6 6 6-6"/>',
};
export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;

// Привязывает разметку к корню: клики по [data-act], ввод в [data-input], выбор в [data-change]
export function mount(root, view, handlers) {
  const run = (attr) => (ev) => {
    const el = ev.target.closest(`[${attr}]`);
    if (el && root.contains(el)) handlers[el.getAttribute(attr)]?.(el, ev);
  };
  root.addEventListener('click', run('data-act'));
  root.addEventListener('input', run('data-input'));
  root.addEventListener('change', run('data-change'));
  root.addEventListener('submit', (ev) => { ev.preventDefault(); handlers[ev.target.dataset.submit]?.(ev.target, ev); });
  root.addEventListener('focusin', (ev) => { if (ev.target.matches('input.num')) ev.target.select(); });
  const render = () => {
    const key = root.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    root.innerHTML = view();
    if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
    handlers.rendered?.(root);
  };
  render();
  return render;
}

// Панель поверх экрана. view и handlers получают { close, render }
export function sheet(title, view, handlers = {}, { onClose, small = false } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = small ? 'sheet small' : 'sheet';
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<header><h2>${esc(title)}</h2>
    <button class="round" type="button" data-close aria-label="Закрыть">${icon('close')}</button></header><div class="sheet-body"></div>`;
  document.body.append(dlg);
  const api = { close: () => dlg.close(), render: () => {}, dlg };
  dlg.querySelector('[data-close]').onclick = api.close;
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) api.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); onClose?.(); });
  dlg.showModal();
  api.render = mount(dlg.querySelector('.sheet-body'), () => view(api), handlers);
  return api;
}

export function ask(title, text, yes, { danger = false, no = 'Отмена' } = {}) {
  return new Promise((resolve) => {
    let answer = false;
    const s = sheet(title, () => `<p class="ask">${esc(text)}</p><div class="stack">
        <button class="btn ${danger ? 'danger' : 'primary'}" data-act="yes">${esc(yes)}</button>
        <button class="btn" data-act="no">${esc(no)}</button></div>`,
      { yes: () => { answer = true; s.close(); }, no: () => s.close() },
      { small: true, onClose: () => resolve(answer) });
  });
}

let toastTimer;
export function toast(text, action) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = action.run;
    el.append(b);
  }
  // Открытый dialog лежит поверх страницы, поэтому сообщение кладём внутрь него
  ([...document.querySelectorAll('dialog[open]')].at(-1) || document.body).append(el);
  if (!action) toastTimer = setTimeout(() => el.remove(), 3500);
}
