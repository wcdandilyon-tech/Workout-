// Apple Fitness link: Today card, Me setup card, the "finish sync" sheet and
// the paste / launch handling. The parsing lives in ../health.js.
import {
  SHORTCUT_NAME, TEMPLATE, EXERCISE_RING_MIN, syncURL, parseHealthText, freshness,
  applyHealth, healthDay, ringClosed, defaultHealth,
} from '../health.js';
import { latestWeightKg } from '../stats.js';
import { isIOS, isStandalone } from '../reminders.js';
import { icon } from '../icons.js';
import { openSheet, closeSheet, sheetOpen, toast, confetti, vibrate } from '../ui.js';
import { esc, dateKey, fmtNum, clamp, relTime } from '../util.js';

// ---------- "waiting for the shortcut" flag (survives iOS reloading the app) ----------

const PENDING_KEY = 'repmap-sync-pending';
const PENDING_MS = 15 * 60 * 1000;

function setPending() { try { localStorage.setItem(PENDING_KEY, String(Date.now())); } catch { /* ignore */ } }
function clearPending() { try { localStorage.removeItem(PENDING_KEY); } catch { /* ignore */ } }
function pendingRecent() {
  try {
    const t = +localStorage.getItem(PENDING_KEY);
    return t > 0 && Date.now() - t < PENDING_MS;
  } catch { return false; }
}

// ---------- helpers ----------

export function syncedAgo(ts, now = Date.now()) {
  const min = Math.round((now - ts) / 60000);
  if (min < 2) return 'just now';
  if (min < 60) return `${min} min ago`;
  return relTime(ts, now);
}

function meter(label, value, goal, unit, cls) {
  const pct = goal > 0 ? clamp((value / goal) * 100, 0, 100) : 0;
  const done = value >= goal;
  return `
    <div class="meter ${cls}">
      <div class="meter-top"><span>${label}${done ? ` ${icon('check', 'done-ic')}` : ''}</span><span><strong>${fmtNum(value)}</strong> / ${fmtNum(goal)} ${unit}</span></div>
      <div class="meter-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${value}">
        <span class="meter-fill" style="width:${pct}%"></span>
      </div>
    </div>`;
}

function dayMeters(state, day) {
  const h = state.health;
  return [
    day.move != null ? meter('Move', day.move, h.moveGoal, 'cal', 'm-move') : '',
    day.exercise != null ? meter('Exercise', day.exercise, EXERCISE_RING_MIN, 'min', 'm-exercise') : '',
    day.steps != null ? meter('Steps', day.steps, h.stepGoal, '', 'm-steps') : '',
  ].join('');
}

// ---------- Today ----------

export function todayCard(ctx) {
  const { state } = ctx;
  const h = state.health;
  const today = dateKey();
  if (!h.lastSync) {
    if (!isIOS()) return '';
    return `
    <section class="card">
      <div class="nudge">
        ${icon('heart')}
        <div><strong>Link Apple Fitness</strong><p class="muted small">See your Move, Exercise minutes and steps here. A closed Exercise ring counts as a workout.</p></div>
        <button class="btn btn-accent btn-sm" data-act="go" data-tab="me" data-anchor="apple">Set up</button>
      </div>
    </section>`;
  }
  const day = healthDay(state, today);
  return `
  <section class="card apple-card" id="apple-today">
    <div class="card-head"><h2>${icon('heart')} Apple Fitness</h2>
      <button class="btn btn-ghost btn-sm" data-act="health-sync">${icon('sync')} Sync</button></div>
    ${day ? `
      ${dayMeters(state, day)}
      <p class="muted small">Synced ${syncedAgo(day.at)}.${ringClosed(state, today) ? ' Exercise ring closed, so today counts as a workout day.' : ''}</p>`
    : `<p class="muted">Nothing synced yet today. Tap <strong>Sync</strong> to pull in your Move, Exercise minutes and steps.</p>`}
  </section>`;
}

// ---------- Me ----------

export function meCard(ctx) {
  const h = ctx.state.health;
  return `
  <section class="card" id="apple">
    <div class="card-head"><h2>${icon('heart')} Apple Fitness</h2>
      ${h.lastSync ? '<span class="pill pill-on">Linked</span>' : '<span class="pill">Not set up</span>'}</div>
    <p class="muted small">Bring your Move calories, Exercise minutes, steps and smart-scale weight from Apple Health (where the Fitness app keeps its data) into RepMap.</p>
    ${h.lastSync ? `<p class="small">Last sync: <strong>${syncedAgo(h.lastSync)}</strong></p>` : ''}
    <div class="btn-row">
      <button class="btn btn-accent" data-act="health-sync">${icon('sync')} Sync now</button>
      <button class="btn btn-ghost" data-act="health-finish">${icon('download')} Paste data</button>
    </div>

    <details class="fold setup-fold" ${h.lastSync ? '' : 'open'}>
      <summary><strong>One-time setup on your iPhone (about 3 minutes)</strong></summary>
      <ol class="steps">
        <li>Open the <strong>Shortcuts</strong> app, tap <strong>+</strong> and name the new shortcut <strong>${esc(SHORTCUT_NAME)}</strong>. Spell it exactly like that.</li>
        <li>Add the action <strong>Find Health Samples</strong>. Set the type to <strong>Steps</strong> and check that the filter reads <strong>Start Date is Today</strong>. Tap <strong>Show More</strong> and set <strong>Group By</strong> to <strong>Day</strong>.</li>
        <li>Add three more <strong>Find Health Samples</strong> actions set up the same way, with the types <strong>Active Energy</strong>, <strong>Exercise Minutes</strong> and <strong>Weight</strong>.</li>
        <li>Add a <strong>Text</strong> action and put this in it:
          <pre class="code-block">${esc(TEMPLATE.replace(/ $/gm, ''))}</pre>
          <button class="btn btn-ghost btn-sm" data-act="health-copy-template">${icon('check')} Copy this text</button></li>
        <li>After each colon, insert the matching <strong>Health Samples</strong> result from above. That's Steps after <em>steps:</em>, Active Energy after <em>move:</em>, Exercise Minutes after <em>exercise:</em> and Weight after <em>weight:</em>. If Shortcuts lets you pick a detail, choose <strong>Value</strong>.</li>
        <li>Add <strong>Copy to Clipboard</strong> as the last action, then tap <strong>Done</strong>.</li>
        <li>Come back here and tap <strong>Sync now</strong>. The first time, allow Shortcuts to read your Health data. Then switch back to RepMap and tap <strong>Paste</strong>.</li>
      </ol>
      <p class="muted small">Group By Day gives the same daily totals as the Fitness app, and it doesn't count your iPhone and Apple Watch twice.</p>
    </details>

    <div class="rem-group">
      <label class="switch"><input type="checkbox" data-change="health-opt" data-k="countWorkouts" ${h.countWorkouts ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span><span class="switch-label">Count a closed Exercise ring (${EXERCISE_RING_MIN}+ min) as a workout day</span></label>
    </div>
    <div class="row-2">
      <label class="field"><span>Move goal (cal)</span><input type="number" inputmode="numeric" min="50" max="5000" step="10" data-change="health-goal" data-k="moveGoal" value="${h.moveGoal}"></label>
      <label class="field"><span>Steps goal</span><input type="number" inputmode="numeric" min="500" max="100000" step="500" data-change="health-goal" data-k="stepGoal" value="${h.stepGoal}"></label>
    </div>

    <div class="callout">
      ${icon('info')}
      <div>
        <strong>Why use a shortcut?</strong>
        <p class="muted small">Apple only lets App Store apps read Health data directly. RepMap is a web app, so your RepMap Sync shortcut reads the numbers and hands them over. Nothing leaves your phone. Fully hands-free syncing would need RepMap rebuilt as a native iPhone app.</p>
      </div>
    </div>
    ${h.lastSync ? `<button class="btn btn-danger-ghost btn-block" data-act="health-forget">${icon('trash')} Remove synced Apple Fitness data</button>` : ''}
  </section>`;
}

// ---------- finish-sync sheet ----------

function finishHtml() {
  return `
    <div class="sheet-head">
      <div><h2>Finish Apple Fitness sync</h2><p class="sub">Bring in what RepMap Sync copied.</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <ol class="steps">
      <li>Tap <strong>Paste from shortcut</strong>.</li>
      <li>When the small <strong>Paste</strong> bubble pops up, tap it.</li>
    </ol>
    <button class="btn btn-accent btn-block btn-lg" data-act="health-paste">${icon('download')} Paste from shortcut</button>
    <details class="fold paste-fold">
      <summary><strong>Paste button not working?</strong></summary>
      <p class="muted small">Touch and hold inside the box, tap <strong>Paste</strong>, then tap <strong>Use this text</strong>.</p>
      <textarea id="health-text" rows="5" spellcheck="false" autocapitalize="off" placeholder="RepMap Health&#10;steps: 8532&#10;move: 412&#10;exercise: 34&#10;weight: 184.2"></textarea>
      <button class="btn btn-ghost btn-block" data-act="health-use-text">Use this text</button>
    </details>
    <div class="btn-row"><button class="btn btn-ghost" data-act="health-sync">${icon('sync')} Run the shortcut again</button></div>`;
}

export function openFinish() {
  clearPending();
  openSheet({ label: 'Finish Apple Fitness sync', render: finishHtml });
}

/** Parse + save pasted text. Returns true when something was imported. */
export function importText(ctx, text) {
  const { state, u } = ctx;
  const refKg = state.weights.length ? latestWeightKg(state) : state.profile.startWeightKg;
  const data = parseHealthText(text, { units: state.profile.units, refKg });
  if (!data) {
    toast('That doesn’t look like data from the RepMap Sync shortcut. Run it again, then come back and paste.', { title: 'Nothing to import', kind: 'warn', ms: 6500 });
    return false;
  }
  const fresh = freshness(state, text);
  if (fresh === 'old') {
    toast('That’s an old copy from an earlier day. Run the shortcut again to get today’s numbers.', { title: 'Old data', kind: 'warn', ms: 6500 });
    return false;
  }
  const res = applyHealth(state, data, { text });
  clearPending();
  closeSheet(true);
  ctx.commit();

  const parts = [];
  if (data.move != null) parts.push(`Move ${fmtNum(data.move)} cal`);
  if (data.exercise != null) parts.push(`Exercise ${data.exercise} min`);
  if (data.steps != null) parts.push(`${fmtNum(data.steps)} steps`);
  if (res.weight) parts.push(`weight ${res.weight === 'added' ? 'logged' : 'updated'} (${fmtNum(u.toW(data.weightKg), 1)} ${u.w})`);
  const ring = res.ringJustClosed && state.health.countWorkouts;
  toast(parts.join(' · '), {
    title: ring ? 'Exercise ring closed. That’s a workout day! 🎉' : fresh === 'same' ? 'Already up to date' : 'Apple Fitness synced',
    kind: ring ? 'win' : 'ok',
    ic: 'heart',
    ms: 5500,
  });
  if (ring) { confetti(); vibrate([20, 40, 20]); }
  return true;
}

// ---------- launch / return from Shortcuts ----------

/** On start-up: read `?result=` (Safari x-success) or reopen the sheet after iOS reloaded the app. */
export function handleLaunch(ctx) {
  let params;
  try { params = new URLSearchParams(location.search); } catch { return; }
  const result = params.get('result');
  const back = params.has('sync') || result != null;
  if (back) history.replaceState(null, '', location.pathname + location.hash);
  if (!ctx.state.onboarded) return;
  if (result && importText(ctx, result)) return;
  if (back || pendingRecent()) openFinish();
}

/** Called when the app comes back to the foreground. */
export function onVisible() {
  if (pendingRecent() && !sheetOpen()) openFinish();
}

// ---------- actions ----------

export const actions = {
  'health-sync'() {
    // In Safari, x-success brings you back to this page afterwards. A Home Screen
    // app can't be reopened by URL, so there you switch back yourself.
    const returnTo = isStandalone() ? null : `${location.origin}${location.pathname}?sync=1`;
    setPending();
    closeSheet(true);
    location.href = syncURL({ returnTo });
    if (!isIOS()) {
      setTimeout(() => {
        if (!document.hidden) toast('Syncing needs the Shortcuts app on your iPhone, with the RepMap Sync shortcut set up.', { title: 'Open RepMap on your iPhone', kind: 'warn', ms: 6000 });
      }, 1500);
    }
  },
  'health-finish'() { openFinish(); },
  'health-paste'(ctx) {
    if (!navigator.clipboard?.readText) {
      document.querySelector('.paste-fold')?.setAttribute('open', '');
      toast('This browser won’t let RepMap read the clipboard. Paste into the box instead.', { kind: 'warn', ms: 5000 });
      return undefined;
    }
    // readText must start inside the tap, before any await, for iOS to show "Paste".
    return navigator.clipboard.readText().then(
      (text) => { importText(ctx, text); },
      () => {
        document.querySelector('.paste-fold')?.setAttribute('open', '');
        toast('Couldn’t read the clipboard. Touch and hold in the box below and tap Paste instead.', { kind: 'warn', ms: 6000 });
      },
    );
  },
  'health-use-text'(ctx) {
    const text = document.getElementById('health-text')?.value || '';
    if (!text.trim()) { toast('Paste the copied text into the box first.', { kind: 'warn' }); return; }
    importText(ctx, text);
  },
  'health-copy-template'() {
    const done = () => toast('Copied. Paste it into the Text action in Shortcuts.', { ic: 'check', kind: 'ok' });
    if (!navigator.clipboard?.writeText) { toast('Copy didn’t work here. Type the five lines by hand.', { kind: 'warn' }); return undefined; }
    return navigator.clipboard.writeText(TEMPLATE.replace(/ $/gm, '')).then(done, () => toast('Copy didn’t work here. Type the five lines by hand.', { kind: 'warn' }));
  },
  'health-forget'(ctx) {
    if (!confirm('Remove all synced Apple Fitness numbers from RepMap? Your Apple Health data isn’t touched, and weights you logged stay.')) return;
    const keep = ctx.state.health;
    ctx.state.health = { ...defaultHealth(), countWorkouts: keep.countWorkouts, moveGoal: keep.moveGoal, stepGoal: keep.stepGoal };
    clearPending();
    ctx.commit();
    toast('Apple Fitness data removed.', { ic: 'trash' });
  },
};

export const changes = {
  'health-opt'(ctx, el) {
    ctx.state.health[el.dataset.k] = el.checked;
    ctx.commit();
  },
  'health-goal'(ctx, el) {
    const k = el.dataset.k;
    const v = Math.round(+el.value);
    const [lo, hi] = k === 'moveGoal' ? [50, 5000] : [500, 100000];
    if (!(v >= lo && v <= hi)) { el.value = ctx.state.health[k]; return; }
    ctx.state.health[k] = v;
    ctx.commit();
  },
};
