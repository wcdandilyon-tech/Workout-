// Me tab: profile & goals, reminders, calendar export, data backup.
import { GOALS, ACTIVITY } from '../data/foods.js';
import { todayTargets, latestWeightKg } from '../stats.js';
import {
  buildICS, notificationsSupported, isIOS, isStandalone, sendNotification,
} from '../reminders.js';
import { hydrate, clearAll, defaultState } from '../store.js';
import { icon } from '../icons.js';
import { openSheet, closeSheet, toast, download } from '../ui.js';
import { esc, dateKey, DAY_NAMES, round, fmtNum, units } from '../util.js';
import { meCard as appleCard } from './apple.js';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function toggle(path, on, label) {
  return `<label class="switch"><input type="checkbox" data-change="rem-on" data-k="${path}" ${on ? 'checked' : ''}><span class="switch-ui" aria-hidden="true"></span><span class="switch-label">${label}</span></label>`;
}

function timeInput(path, value, label) {
  return `<label class="time-field"><span>${label}</span><input type="time" data-change="rem-time" data-k="${path}" value="${esc(value)}"></label>`;
}

function dayPicker(key, days) {
  return `<div class="days" role="group" aria-label="Days">
    ${DAY_ORDER.map((d) => `<button class="day" aria-pressed="${days.includes(d)}" data-act="rem-day" data-k="${key}" data-d="${d}">${DAY_NAMES[d][0]}<span class="sr">${DAY_NAMES[d]}</span></button>`).join('')}
  </div>`;
}

export function notifStatus() {
  if (!notificationsSupported()) {
    if (isIOS() && !isStandalone()) return { state: 'install', text: 'On iPhone, add RepMap to your Home Screen first to get notifications.' };
    return { state: 'unsupported', text: 'This browser can’t show notifications. You’ll still get in-app reminders, and you can add them to your calendar.' };
  }
  if (Notification.permission === 'granted') return { state: 'granted', text: 'Notifications allowed.' };
  if (Notification.permission === 'denied') return { state: 'denied', text: 'Notifications are blocked. Allow them for this app in your phone or browser settings.' };
  return { state: 'ask', text: 'Tap “Turn on” and allow notifications when asked.' };
}

export function render(ctx) {
  const { state, u } = ctx;
  const p = state.profile;
  const r = state.reminders;
  const t = todayTargets(state);
  const ns = notifStatus();
  const ft = Math.floor(p.heightCm / 2.54 / 12);
  const inch = Math.round(p.heightCm / 2.54 - ft * 12);
  const water = r.water;

  return `
  <header class="page-head"><div><h1>Me</h1><p class="sub">Profile, goals & reminders</p></div></header>

  <section class="card">
    <h2>${icon('user')} Profile</h2>
    <label class="field"><span>Name</span><input data-change="profile" data-k="name" value="${esc(p.name)}" placeholder="Your first name" autocomplete="given-name"></label>
    <div class="row-2">
      <label class="field"><span>Sex (for calorie math)</span>
        <select data-change="profile" data-k="sex">
          <option value="male" ${p.sex === 'male' ? 'selected' : ''}>Male</option>
          <option value="female" ${p.sex === 'female' ? 'selected' : ''}>Female</option>
          <option value="other" ${p.sex === 'other' ? 'selected' : ''}>Prefer not to say</option>
        </select></label>
      <label class="field"><span>Age</span><input type="number" inputmode="numeric" min="13" max="100" data-change="profile" data-k="age" value="${p.age}"></label>
    </div>
    ${u.imp ? `<div class="row-2">
      <label class="field"><span>Height (ft)</span><input type="number" inputmode="numeric" min="3" max="8" data-change="height-ft" value="${ft}"></label>
      <label class="field"><span>Height (in)</span><input type="number" inputmode="numeric" min="0" max="11" data-change="height-in" value="${inch}"></label>
    </div>` : `<label class="field"><span>Height (cm)</span><input type="number" inputmode="numeric" min="100" max="250" data-change="profile" data-k="heightCm" value="${round(p.heightCm)}"></label>`}
    <div class="row-2">
      <label class="field"><span>Units</span>
        <select data-change="profile" data-k="units">
          <option value="imperial" ${p.units !== 'metric' ? 'selected' : ''}>lb, oz, mi</option>
          <option value="metric" ${p.units === 'metric' ? 'selected' : ''}>kg, ml, km</option>
        </select></label>
      <label class="field"><span>Theme</span>
        <select data-change="profile" data-k="theme">
          <option value="auto" ${p.theme === 'auto' ? 'selected' : ''}>Match phone</option>
          <option value="light" ${p.theme === 'light' ? 'selected' : ''}>Light</option>
          <option value="dark" ${p.theme === 'dark' ? 'selected' : ''}>Dark</option>
        </select></label>
    </div>
  </section>

  <section class="card">
    <h2>${icon('flame')} Goals</h2>
    <div class="goal-list">
      ${Object.entries(GOALS).map(([id, g]) => `
        <button class="goal-opt" aria-pressed="${p.goal === id}" data-act="set-goal" data-v="${id}">
          <strong>${esc(g.name)}</strong><span>${esc(g.blurb)}</span>
        </button>`).join('')}
    </div>
    <div class="row-2">
      <label class="field"><span>Goal weight (${u.w})</span><input type="number" inputmode="decimal" step="0.1" data-change="goal-weight" value="${p.goalWeightKg ? round(u.toW(p.goalWeightKg), 1) : ''}" placeholder="Optional"></label>
      <label class="field"><span>Workouts per week</span><input type="number" inputmode="numeric" min="1" max="7" data-change="profile" data-k="weeklyTarget" value="${p.weeklyTarget}"></label>
    </div>
    <label class="field"><span>Activity level</span>
      <select data-change="profile" data-k="activity">
        ${ACTIVITY.map((a) => `<option value="${a.id}" ${p.activity === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}
      </select></label>
    <p class="muted small">Your targets: ${fmtNum(t.kcal)} cal · ${t.protein} g protein · ${fmtNum(u.toV(t.water))} ${u.v} water a day (current weight ${fmtNum(u.toW(latestWeightKg(state)), 1)} ${u.w}).</p>
  </section>

  <section class="card" id="reminders">
    <div class="card-head"><h2>${icon('bell')} Reminders</h2>
      ${r.on ? `<span class="pill pill-on">On</span>` : `<span class="pill">Off</span>`}</div>
    <p class="muted small">${esc(ns.text)}</p>
    ${ns.state === 'install' ? `
      <ol class="steps">
        <li>Tap the <strong>Share</strong> button ${icon('share')} in Safari.</li>
        <li>Choose <strong>Add to Home Screen</strong>.</li>
        <li>Open RepMap from your Home Screen and come back here to turn reminders on.</li>
      </ol>` : ''}
    <div class="btn-row">
      ${r.on
        ? `<button class="btn btn-ghost" data-act="reminders-off">Turn off</button><button class="btn btn-ghost" data-act="test-notif">${icon('bell')} Send a test</button>`
        : `<button class="btn btn-accent" data-act="reminders-on">${icon('bell')} Turn on reminders</button>`}
    </div>

    <div class="rem-group">
      ${toggle('workout', r.workout.on, 'Workout reminders')}
      ${r.workout.on ? `${dayPicker('workout', r.workout.days)}${timeInput('workout.time', r.workout.time, 'Time')}` : ''}
    </div>
    <div class="rem-group">
      ${toggle('water', water.on, 'Water reminders')}
      ${water.on ? `<div class="row-2">
        ${timeInput('water.start', water.start, 'From')}
        ${timeInput('water.end', water.end, 'Until')}</div>
        <label class="time-field"><span>Remind me every</span><select data-change="rem-every">
          ${[60, 90, 120, 180].map((m) => `<option value="${m}" ${water.every === m ? 'selected' : ''}>${m < 120 ? m + ' minutes' : m / 60 + ' hours'}</option>`).join('')}
        </select></label>` : ''}
    </div>
    <div class="rem-group">
      ${toggle('meals', r.meals.on, 'Healthy food ideas at meal times')}
      ${r.meals.on ? `<div class="row-2">
        ${timeInput('meals.breakfast', r.meals.breakfast, 'Breakfast')}
        ${timeInput('meals.lunch', r.meals.lunch, 'Lunch')}
        ${timeInput('meals.snack', r.meals.snack, 'Snack')}
        ${timeInput('meals.dinner', r.meals.dinner, 'Dinner')}</div>` : ''}
    </div>
    <div class="rem-group">
      ${toggle('refuel', r.refuel.on, 'Post-workout refuel reminder')}
    </div>
    <div class="rem-group">
      ${toggle('weigh', r.weigh.on, 'Weigh-in reminders')}
      ${r.weigh.on ? `${dayPicker('weigh', r.weigh.days)}${timeInput('weigh.time', r.weigh.time, 'Time')}` : ''}
    </div>
    <div class="rem-group">
      ${toggle('motivate', r.motivate.on, 'Daily motivation')}
      ${r.motivate.on ? timeInput('motivate.time', r.motivate.time, 'Time') : ''}
    </div>
    <div class="rem-group">
      ${toggle('bedtime', r.bedtime.on, 'Bedtime wind-down')}
      ${r.bedtime.on ? timeInput('bedtime.time', r.bedtime.time, 'Time') : ''}
    </div>

    <div class="callout">
      ${icon('calendar')}
      <div>
        <strong>Never miss one: add them to your calendar</strong>
        <p class="muted small">Phones pause web apps in the background, so app notifications are most reliable while RepMap is open or recently used. Adding your reminders to your phone's calendar makes them pop up even when the app is closed.</p>
        <button class="btn btn-ghost btn-sm" data-act="ics-open">${icon('download')} Add to calendar</button>
      </div>
    </div>
  </section>

  ${appleCard(ctx)}

  <section class="card">
    <h2>${icon('download')} Your data</h2>
    <p class="muted small">Everything is stored privately on this device — no account, nothing uploaded. Back up now and then so you never lose your history.</p>
    <div class="btn-row">
      <button class="btn btn-ghost" data-act="export">${icon('download')} Back up</button>
      <label class="btn btn-ghost">${icon('upload')} Restore<input type="file" accept="application/json,.json" data-change="import" hidden></label>
    </div>
    <button class="btn btn-danger-ghost btn-block" data-act="reset">${icon('trash')} Erase all data</button>
  </section>

  <p class="disclaimer">RepMap gives general fitness and nutrition guidance, not medical advice. Talk to a doctor before starting a new program if you have any health concerns.</p>`;
}

// ---------- calendar export ----------

function icsHtml(ctx) {
  const c = ctx.ui.ics;
  const opt = (k, label) => `<label class="check"><input type="checkbox" data-change="ics-type" data-k="${k}" ${c.types.includes(k) ? 'checked' : ''}><span>${label}</span></label>`;
  return `
    <div class="sheet-head">
      <div><h2>Add reminders to calendar</h2><p class="sub">Uses your current reminder times.</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    ${opt('workout', 'Workout days')}
    ${opt('meal', 'Healthy food ideas')}
    ${opt('weigh', 'Weigh-ins')}
    ${opt('motivate', 'Daily motivation')}
    ${opt('water', 'Water breaks (repeat daily)')}
    ${opt('bedtime', 'Bedtime wind-down')}
    <label class="field"><span>How far ahead</span>
      <select data-change="ics-days">${[14, 30, 60, 90].map((d) => `<option value="${d}" ${c.days === d ? 'selected' : ''}>${d} days</option>`).join('')}</select></label>
    <ol class="steps small">
      <li>Tap <strong>Download</strong> below.</li>
      <li>On iPhone, open the file and tap <strong>Add All</strong> (you can pick a calendar).</li>
      <li>Re-download every month so the meal ideas and motivation keep changing.</li>
    </ol>
    <button class="btn btn-accent btn-block btn-lg" data-act="ics-download">${icon('download')} Download calendar file</button>`;
}

// ---------- actions ----------

export const actions = {
  'set-goal'(ctx, el) { ctx.state.profile.goal = el.dataset.v; ctx.commit(); toast(`Goal set: ${GOALS[el.dataset.v].name}`, { ic: 'check', kind: 'ok' }); },

  async 'reminders-on'(ctx) {
    const { state } = ctx;
    const ns = notifStatus();
    if (ns.state === 'install') {
      state.reminders.on = true;
      ctx.commit();
      toast('In-app reminders are on. Add RepMap to your Home Screen for phone notifications.', { ic: 'bell', ms: 6000 });
      return;
    }
    if (ns.state === 'unsupported') {
      state.reminders.on = true;
      ctx.commit();
      toast('In-app reminders are on. Use “Add to calendar” for alerts when the app is closed.', { ic: 'bell', ms: 6000 });
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      try { perm = await Notification.requestPermission(); } catch { perm = 'denied'; }
    }
    state.reminders.on = true;
    ctx.commit();
    if (perm === 'granted') {
      sendNotification('Reminders are on ✅', 'RepMap will nudge you to train, hydrate and eat well.', 'welcome');
      toast('You’ll get workout, water and food reminders.', { title: 'Reminders on', ic: 'bell', kind: 'ok' });
    } else {
      toast('Notifications are blocked, so you’ll only see in-app reminders. You can allow them in Settings.', { ic: 'bell', kind: 'warn', ms: 6000 });
    }
  },
  'reminders-off'(ctx) { ctx.state.reminders.on = false; ctx.commit(); toast('Reminders turned off', { ic: 'bell' }); },
  async 'test-notif'() {
    const ok = await sendNotification('Water break 💧', 'This is what your reminders look like. Stay hydrated!', 'test');
    toast(ok ? 'Test notification sent.' : 'Couldn’t send a notification — check your notification settings.', { ic: 'bell', kind: ok ? 'ok' : 'warn' });
  },
  'rem-day'(ctx, el) {
    const r = ctx.state.reminders[el.dataset.k];
    const d = +el.dataset.d;
    r.days = r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d].sort();
    ctx.commit();
  },

  'ics-open'(ctx) {
    ctx.ui.ics = { types: ['workout', 'meal', 'weigh', 'motivate'], days: 30 };
    openSheet({ label: 'Add reminders to calendar', render: () => icsHtml(ctx) });
  },
  'ics-download'(ctx) {
    const c = ctx.ui.ics;
    if (!c.types.length) { toast('Pick at least one type of reminder.', { kind: 'warn' }); return; }
    const text = buildICS(ctx.state, { days: c.days, types: c.types });
    download(`repmap-reminders-${dateKey()}.ics`, text, 'text/calendar');
    closeSheet();
    toast('Open the downloaded file to add the reminders to your calendar.', { title: 'Calendar file ready', ic: 'calendar', ms: 5000 });
  },

  export(ctx) {
    const data = JSON.stringify({ app: 'RepMap', exported: new Date().toISOString(), ...ctx.state }, null, 1);
    download(`repmap-backup-${dateKey()}.json`, data, 'application/json');
    toast('Backup downloaded. Keep it somewhere safe (Files, iCloud Drive…).', { ic: 'download', ms: 5000 });
  },
  reset(ctx) {
    if (!confirm('Erase ALL workouts, weights, water and settings on this device? This cannot be undone.')) return;
    if (!confirm('Last check — erase everything?')) return;
    clearAll();
    ctx.replaceState(defaultState());
    toast('All data erased.', { ic: 'trash' });
  },
};

export const changes = {
  profile(ctx, el) {
    const p = ctx.state.profile;
    const k = el.dataset.k;
    const num = ['age', 'heightCm', 'weeklyTarget'].includes(k);
    let v = num ? +el.value : el.value;
    if (k === 'weeklyTarget') v = Math.min(7, Math.max(1, Math.round(v) || 3));
    if (k === 'age') v = Math.min(100, Math.max(13, Math.round(v) || 30));
    if (k === 'heightCm' && !(v > 90 && v < 260)) return;
    p[k] = v;
    if (k === 'units') {
      // friendlier default container sizes for each system
      p.glassMl = v === 'metric' ? 250 : 237;
      p.bottleMl = 500;
    }
    ctx.commit();
  },
  'height-ft'(ctx, el) {
    const p = ctx.state.profile;
    const inch = Math.round(p.heightCm / 2.54) % 12;
    const ft = Math.max(3, Math.min(8, +el.value || 5));
    p.heightCm = round((ft * 12 + inch) * 2.54, 1);
    ctx.commit();
  },
  'height-in'(ctx, el) {
    const p = ctx.state.profile;
    const ft = Math.floor(Math.round(p.heightCm / 2.54) / 12);
    const inch = Math.max(0, Math.min(11, +el.value || 0));
    p.heightCm = round((ft * 12 + inch) * 2.54, 1);
    ctx.commit();
  },
  'goal-weight'(ctx, el) {
    const v = +el.value;
    ctx.state.profile.goalWeightKg = v > 20 ? round(units(ctx.state.profile.units).fromW(v), 3) : null;
    ctx.commit();
  },
  'rem-on'(ctx, el) {
    ctx.state.reminders[el.dataset.k].on = el.checked;
    ctx.commit();
  },
  'rem-time'(ctx, el) {
    if (!el.value) return;
    const [group, key] = el.dataset.k.split('.');
    ctx.state.reminders[group][key] = el.value;
    ctx.commit();
  },
  'rem-every'(ctx, el) { ctx.state.reminders.water.every = +el.value; ctx.commit(); },
  'ics-type'(ctx, el) {
    const c = ctx.ui.ics;
    c.types = el.checked ? [...new Set([...c.types, el.dataset.k])] : c.types.filter((x) => x !== el.dataset.k);
  },
  'ics-days'(ctx, el) { ctx.ui.ics.days = +el.value; },
  import(ctx, el) {
    const file = el.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || !Array.isArray(data.lifts) || !data.profile) throw new Error('not a backup');
        if (!confirm('Replace the data on this device with this backup?')) return;
        delete data.app; delete data.exported;
        ctx.replaceState(hydrate(data));
        toast('Backup restored.', { ic: 'check', kind: 'ok' });
      } catch {
        toast('That file is not a RepMap backup.', { kind: 'warn' });
      }
    };
    reader.readAsText(file);
    el.value = '';
  },
};
