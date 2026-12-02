// Generic UI pieces: toasts, bottom sheets, confetti. No app state here.
import { icon } from './icons.js';
import { esc } from './util.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- Toasts ----------
export function toast(msg, { title = '', kind = 'info', ms = 3200, ic = null } = {}) {
  const wrap = $('#toasts');
  // keep the screen calm: at most two toasts at once
  while (wrap.children.length >= 2) wrap.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `${ic ? `<span class="toast-ic">${icon(ic)}</span>` : ''}
    <div>${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(msg)}</span></div>`;
  wrap.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); };
  el.addEventListener('click', close);
  setTimeout(close, ms);
}

// ---------- Bottom sheet ----------
let current = null;

/**
 * Open a bottom sheet. `render()` returns its inner HTML and is called again by
 * refreshSheet() after state changes. `onClose` runs when it is dismissed.
 */
export function openSheet({ render, mount, onClose, cls = '', label = 'Dialog' }) {
  closeSheet(true);
  const root = $('#sheet-root');
  root.innerHTML = `<div class="overlay" data-act="close-sheet"></div>
    <div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}">
      <div class="grabber" aria-hidden="true"></div>
      <div class="sheet-body"></div>
    </div>`;
  current = { render, mount, onClose, prevFocus: document.activeElement };
  document.body.classList.add('sheet-open');
  refreshSheet();
  requestAnimationFrame(() => root.classList.add('open'));
  enableSwipeClose($('.sheet', root));
}

export function refreshSheet({ keepScroll = true } = {}) {
  if (!current) return;
  const body = $('#sheet-root .sheet-body');
  const sheet = $('#sheet-root .sheet');
  const top = sheet.scrollTop;
  body.innerHTML = current.render();
  if (keepScroll) sheet.scrollTop = top;
  current.mount?.(body);
}

export function sheetOpen() {
  return !!current;
}

export function closeSheet(immediate = false) {
  if (!current) return;
  const { onClose, prevFocus } = current;
  current = null;
  const root = $('#sheet-root');
  document.body.classList.remove('sheet-open');
  root.classList.remove('open');
  const clear = () => { if (!current) root.innerHTML = ''; };
  if (immediate) clear(); else setTimeout(clear, 260);
  onClose?.();
  prevFocus?.focus?.({ preventScroll: true });
}

function enableSwipeClose(sheet) {
  let y0 = null;
  let dy = 0;
  sheet.addEventListener('touchstart', (e) => {
    if (sheet.scrollTop > 0 || !e.target.closest('.grabber, .sheet-head')) return;
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  sheet.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  sheet.addEventListener('touchend', () => {
    if (y0 == null) return;
    sheet.style.transform = '';
    if (dy > 90) closeSheet();
    y0 = null;
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && current) closeSheet();
});

// ---------- Confetti ----------
export function confetti(n = 36) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  const colors = ['#e0601a', '#257de0', '#0aac23', '#f2a600', '#9887ef', '#ee7fac'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = `${50 + (Math.random() - 0.5) * 30}%`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}vw`);
    p.style.setProperty('--dy', `${60 + Math.random() * 50}vh`);
    p.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    p.style.animationDelay = `${Math.random() * 120}ms`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1800);
}

export function vibrate(pattern = 30) {
  try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
}

/** Trigger a file download from a string. */
export function download(filename, text, type = 'application/octet-stream') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
