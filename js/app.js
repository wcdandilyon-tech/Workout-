// RepMap — app shell: state, routing, event delegation, rest timer, reminders.
import { load, save } from './store.js';
import { checkBadges } from './badges.js';
import { units, dateKey } from './util.js';
import { $, toast, confetti, closeSheet, refreshSheet, sheetOpen, vibrate } from './ui.js';
import { initTips, hideTip } from './charts.js';
import { startEngine, sendNotification } from './reminders.js';
import { icon } from './icons.js';

import * as today from './views/today.js';
import * as train from './views/train.js';
import * as fuel from './views/fuel.js';
import * as progress from './views/progress.js';
import * as me from './views/me.js';
import * as onboarding from './views/onboarding.js';
import * as shared from './views/shared.js';
import * as apple from './views/apple.js';

const VIEWS = { today, train, fuel, progress, me };
const TABS = [
  { id: 'today', name: 'Today', icon: 'home' },
  { id: 'train', name: 'Train', icon: 'dumbbell' },
  { id: 'fuel', name: 'Fuel', icon: 'apple' },
  { id: 'progress', name: 'Progress', icon: 'chart' },
  { id: 'me', name: 'Me', icon: 'user' },
];

let state = load();

const ui = {
  tab: TABS.some((t) => t.id === location.hash.slice(1)) ? location.hash.slice(1) : 'today',
  view: 'front',
  mapMode: 'recovery',
  wRange: '3m',
  ideaSeed: 0,
  fuelSlot: null,
  histMore: false,
  ob: { step: 0, weightKg: null },
  rest: null,
};

const ctx = {
  get state() { return state; },
  ui,
  get u() { return units(state.profile.units); },
  commit,
  render,
  go,
  replaceState(next) {
    state = next;
    save(state);
    applyTheme();
    render();
    if (!state.onboarded) openOnboarding();
  },
  renderOnboarding,
  closeOnboarding,
};

// ---------- state ----------

function commit({ quiet = false } = {}) {
  const fresh = checkBadges(state);
  if (!save(state)) toast('Could not save — your device storage may be full.', { kind: 'warn' });
  applyTheme();
  if (!quiet) {
    render();
    if (sheetOpen()) refreshSheet();
  }
  if (fresh.length) {
    setTimeout(() => {
      confetti();
      vibrate([20, 40, 20]);
      if (fresh.length === 1) {
        toast(fresh[0].desc, { title: `Badge unlocked: ${fresh[0].name} ⭐`, kind: 'win', ic: 'star', ms: 4500 });
      } else {
        toast(fresh.map((b) => b.name).join(', '), { title: `${fresh.length} badges unlocked ⭐`, kind: 'win', ic: 'star', ms: 5000 });
      }
    }, 700);
  }
}

function applyTheme() {
  const t = state.profile.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

// ---------- rendering ----------

function renderTabbar() {
  $('#tabbar').innerHTML = TABS.map((t) => `
    <button class="tab" data-act="go" data-tab="${t.id}" aria-current="${ui.tab === t.id ? 'page' : 'false'}">
      ${icon(t.icon)}<span>${t.name}</span>
    </button>`).join('');
}

function render() {
  hideTip();
  renderTabbar();
  const view = VIEWS[ui.tab];
  const main = $('#main');
  main.innerHTML = view.render(ctx);
  view.mount?.(ctx);
}

function go(tab, anchor) {
  if (!VIEWS[tab]) return;
  const changed = tab !== ui.tab;
  ui.tab = tab;
  if (tab !== 'fuel') ui.fuelSlot = null;
  history.replaceState(null, '', `#${tab}`);
  render();
  if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else if (changed) window.scrollTo(0, 0);
}

// ---------- onboarding ----------

function openOnboarding() {
  ui.ob = { step: 0, weightKg: null };
  $('#onboard').hidden = false;
  document.body.classList.add('onboarding');
  renderOnboarding();
}

function renderOnboarding() {
  $('#onboard').innerHTML = onboarding.render(ctx);
  $('#onboard').scrollTop = 0;
}

function closeOnboarding() {
  $('#onboard').hidden = true;
  $('#onboard').innerHTML = '';
  document.body.classList.remove('onboarding');
  go('today');
}

// ---------- rest timer ----------

function restTick() {
  const pill = $('#rest-pill');
  if (!ui.rest) { pill.hidden = true; return; }
  const left = Math.max(0, Math.round((ui.rest.end - Date.now()) / 1000));
  pill.hidden = false;
  pill.querySelector('.rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left <= 0) {
    clearInterval(ui.rest.id);
    ui.rest = null;
    pill.hidden = true;
    vibrate([200, 100, 200]);
    toast('Time for your next set!', { title: 'Rest over', ic: 'timer', kind: 'ok' });
    if (document.hidden) sendNotification('Rest over ⏱️', 'Time for your next set!', 'rest');
  }
}

function startRest(sec) {
  if (ui.rest) clearInterval(ui.rest.id);
  ui.rest = { end: Date.now() + sec * 1000, id: setInterval(restTick, 250) };
  restTick();
}

// ---------- events ----------

const ACTIONS = {
  ...shared.actions,
  ...today.actions,
  ...train.actions,
  ...fuel.actions,
  ...progress.actions,
  ...me.actions,
  ...onboarding.actions,
  ...apple.actions,
  go(c, el) { closeSheet(true); go(el.dataset.tab, el.dataset.anchor); },
  'close-sheet'() { closeSheet(); },
  rest(c, el) { startRest(+el.dataset.sec); toast(`Rest timer: ${el.dataset.sec}s`, { ic: 'timer', ms: 1500 }); },
  'rest-cancel'() { if (ui.rest) clearInterval(ui.rest.id); ui.rest = null; restTick(); },
};

const CHANGES = { ...me.changes, ...apple.changes };

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  Promise.resolve(fn(ctx, el, e)).catch((err) => {
    console.error(err);
    toast('Something went wrong. Please try again.', { kind: 'warn' });
  });
});

// Keyboard support for SVG muscles and other role="button" elements.
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role="button"][data-act]:not(button)')) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  CHANGES[el.dataset.change]?.(ctx, el, e);
});

document.addEventListener('input', (e) => {
  if (e.target.dataset?.set != null) train.onInput(ctx, e.target);
});

window.addEventListener('hashchange', () => {
  const t = location.hash.slice(1);
  if (VIEWS[t] && t !== ui.tab) go(t);
});

let resizeT;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => { if (ui.tab === 'progress') progress.mount(ctx); }, 150);
});

// Re-render at midnight / when returning to the app so "today" stays current.
let lastDay = dateKey();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (dateKey() !== lastDay) { lastDay = dateKey(); render(); }
  if (state.onboarded) apple.onVisible(); // back from the RepMap Sync shortcut
});

// ---------- boot ----------

function boot() {
  applyTheme();
  initTips();
  $('#rest-pill').innerHTML = `${icon('timer')}<span>Rest</span><span class="rest-time">0:00</span><button class="icon-btn" data-act="rest-cancel" aria-label="Stop rest timer">${icon('x')}</button>`;
  render();
  if (!state.onboarded) openOnboarding();
  apple.handleLaunch(ctx);

  startEngine({
    getState: () => state,
    commit: () => commit({ quiet: true }),
    onFire: (item) => {
      if (!state.reminders.on) return;
      toast(item.body, { title: item.title, ic: item.type === 'water' ? 'drop' : item.type === 'meal' ? 'utensils' : 'bell', ms: 7000 });
      if (ui.tab === 'today') render();
    },
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }
  navigator.storage?.persist?.().catch(() => {});
}

boot();
