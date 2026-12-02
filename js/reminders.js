// Reminder schedule, in-app notification engine and calendar (.ics) export.
import { dateKey, timeToMinutes, minutesToTime, addDays, parseKey, units, round } from './util.js';
import { MEALS, GOALS } from './data/foods.js';
import { MUSCLES } from './data/muscles.js';
import {
  quoteOfDay, WORKOUT_NUDGES, WATER_NUDGES, WEIGH_NUDGES, BEDTIME_NUDGES,
} from './data/motivation.js';
import { muscleStatus, waterTotal, todayTargets, activeDates, byDate } from './stats.js';

const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const seeded = (arr, seed) => arr[hash(seed) % arr.length];

/** A meal idea for a slot that suits the goal, stable for a given seed. */
export function mealIdea(goal, slot, seed = dateKey()) {
  const fit = MEALS.filter((m) => m.meals.includes(slot) && m.goals.includes(goal));
  const pool = fit.length ? fit : MEALS.filter((m) => m.meals.includes(slot));
  return seeded(pool, seed + slot);
}

const BIG = ['chest', 'lats', 'upperBack', 'quads', 'hamstrings', 'glutes', 'shoulders'];

/** "Chest, Lats & Quads" — big muscle groups that are fully recovered. */
export function readyMuscles(state, now = Date.now()) {
  const st = muscleStatus(state, now);
  const ready = BIG.filter((m) => st[m].level === 0);
  // prefer the ones that have rested longest
  ready.sort((a, b) => (st[a].ts || 0) - (st[b].ts || 0));
  return ready.slice(0, 3).map((m) => MUSCLES[m].name);
}

const joinNames = (names) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;

function mealBody(meal) {
  return `Try: ${meal.name} — about ${meal.kcal} cal, ${meal.protein} g protein. ${meal.why}`;
}

/**
 * Every reminder for one day. With `live`, messages use today's real progress
 * and reminders that no longer make sense are skipped (e.g. water goal met).
 */
export function buildSchedule(state, date, { live = false, now = Date.now() } = {}) {
  const r = state.reminders;
  const goal = state.profile.goal || 'maintain';
  const dow = parseKey(date).getDay();
  const u = units(state.profile.units);
  const items = [];
  const add = (key, time, type, title, body) => items.push({ key, min: timeToMinutes(time), time, type, title, body });

  if (r.motivate.on) {
    add('motivate', r.motivate.time, 'motivate', 'Daily motivation 🔥', quoteOfDay(date));
  }

  if (r.weigh.on && r.weigh.days.includes(dow)) {
    add('weigh', r.weigh.time, 'weigh', 'Weigh-in ⚖️', seeded(WEIGH_NUDGES, date));
  }

  if (r.meals.on) {
    const slots = [['breakfast', 'Breakfast idea 🍳'], ['lunch', 'Lunch idea 🥗'], ['snack', 'Healthy snack 🍎'], ['dinner', 'Dinner idea 🍽️']];
    for (const [slot, title] of slots) {
      if (!r.meals[slot]) continue;
      add(`meal-${slot}`, r.meals[slot], 'meal', title, mealBody(mealIdea(goal, slot, date)));
    }
  }

  if (r.workout.on && r.workout.days.includes(dow)) {
    const trainedToday = live && activeDates(state).has(date);
    if (!trainedToday) {
      let body = seeded(WORKOUT_NUDGES.slice(1), date);
      if (live) {
        const ready = readyMuscles(state, now);
        if (ready.length) {
          body = WORKOUT_NUDGES[0].replace('{ready}', joinNames(ready)).replace('{readyVerb}', ready.length > 1 ? 'are' : 'is');
        }
      }
      add('workout', r.workout.time, 'workout', 'Time to work out 💪', body);
    }
  }

  if (r.water.on) {
    const start = timeToMinutes(r.water.start);
    const end = timeToMinutes(r.water.end);
    const every = Math.max(30, r.water.every || 120);
    const goalMl = todayTargets(state, date).water;
    const have = live ? waterTotal(state, date) : 0;
    if (!live || have < goalMl) {
      for (let m = start; m <= end; m += every) {
        let body = seeded(WATER_NUDGES, date + m);
        if (live) {
          body = `You're at ${round(u.toV(have))} of ${round(u.toV(goalMl))} ${u.v} today. ${body}`;
        }
        add(`water-${m}`, minutesToTime(m), 'water', 'Water break 💧', body);
      }
    }
  }

  // Post-workout refuel: 45 minutes after the latest logged set today.
  if (live && r.refuel.on) {
    const todays = byDate(state.lifts, date);
    if (todays.length) {
      const last = Math.max(...todays.map((l) => l.ts));
      const at = new Date(last + 45 * 60000);
      if (dateKey(at) === date) {
        const meal = mealIdea(goal, 'post', date + 'refuel');
        add('refuel', minutesToTime(at.getHours() * 60 + at.getMinutes()), 'meal', 'Refuel your gains 🥤',
          `Get 20–40 g of protein in the next hour or two. ${mealBody(meal)}`);
      }
    }
  }

  if (r.bedtime.on) {
    add('bedtime', r.bedtime.time, 'bedtime', 'Wind down 😴', seeded(BEDTIME_NUDGES, date));
  }

  return items.sort((a, b) => a.min - b.min);
}

/** Upcoming reminders for today from now on. */
export function upcoming(state, now = new Date()) {
  const date = dateKey(now);
  const min = now.getHours() * 60 + now.getMinutes();
  return buildSchedule(state, date, { live: true, now: now.getTime() }).filter((i) => i.min > min);
}

// ---------- In-app engine ----------

const GRACE_MIN = 45; // a reminder can still fire up to 45 min late (e.g. app reopened)

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function isIOS() {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

export async function sendNotification(title, body, tag = 'repmap') {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  const opts = { body, tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { url: './' } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) { await reg.showNotification(title, opts); return true; }
  } catch { /* fall through */ }
  try { new Notification(title, opts); return true; } catch { return false; }
}

/**
 * Checks the schedule every 30 seconds while the app is open (and whenever
 * it comes back to the foreground). `onFire(item)` shows the in-app toast.
 */
export function startEngine({ getState, commit, onFire }) {
  const tick = () => {
    const state = getState();
    if (!state.onboarded) return;
    const now = new Date();
    const date = dateKey(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const items = buildSchedule(state, date, { live: true, now: now.getTime() });
    let changed = false;
    let latest = null; // if several are due at once (app reopened), only show the newest
    for (const it of items) {
      const k = `${date}|${it.key}`;
      if (state.fired[k] || it.min > nowMin) continue;
      state.fired[k] = 1;
      changed = true;
      if (nowMin - it.min <= GRACE_MIN) latest = it;
    }
    if (latest) {
      if (state.reminders.on) sendNotification(latest.title, latest.body, latest.key);
      onFire?.(latest);
    }
    // keep only today's markers
    for (const k of Object.keys(state.fired)) if (!k.startsWith(date)) { delete state.fired[k]; changed = true; }
    if (changed) commit();
  };
  tick();
  const id = setInterval(tick, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  return () => clearInterval(id);
}

// ---------- Calendar export ----------

const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Fold lines longer than 75 octets per RFC 5545. */
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '';
  let len = 0;
  for (const ch of line) {
    const l = new TextEncoder().encode(ch).length;
    if (len + l > (out.length ? 74 : 75)) { out.push(cur); cur = ''; len = 0; }
    cur += ch;
    len += l;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const icsDate = (key, min) => `${key.replace(/-/g, '')}T${minutesToTime(min).replace(':', '')}00`;

/**
 * Build an .ics calendar with alarms so the phone's own calendar delivers
 * reminders even when the app is closed. `types` filters reminder types.
 */
export function buildICS(state, { days = 30, start = dateKey(), types = ['workout', 'meal', 'weigh', 'motivate', 'bedtime'] } = {}) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RepMap//Reminders//EN', 'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH', 'X-WR-CALNAME:RepMap reminders',
  ];
  const push = (date, it, extra = []) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${date}-${it.key}-${hash(it.title + it.body)}@repmap`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(date, it.min)}`,
      `DTEND:${icsDate(date, Math.min(it.min + 10, 1439))}`,
      ...extra,
      `SUMMARY:${icsEscape(it.title)}`,
      `DESCRIPTION:${icsEscape(it.body)}`,
      'TRANSP:TRANSPARENT',
      'CATEGORIES:RepMap',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(it.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT',
    );
  };

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    for (const it of buildSchedule(state, date)) {
      if (it.type === 'water' || !types.includes(it.type)) continue;
      if (date === dateKey(now) && it.min <= nowMin) continue; // already passed today
      push(date, it);
    }
  }
  // Water reminders repeat daily with the same text, so use one recurring event per slot.
  if (types.includes('water') && state.reminders.water.on) {
    for (const it of buildSchedule(state, start).filter((x) => x.type === 'water')) {
      push(start, { ...it, body: 'Grab a glass of water and log it in RepMap.' }, [`RRULE:FREQ=DAILY;COUNT=${days}`]);
    }
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function goalTip(goal, seed = dateKey()) {
  return seeded(GOALS[goal]?.tips || GOALS.maintain.tips, seed + 'tip');
}
