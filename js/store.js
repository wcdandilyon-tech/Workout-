// App state: defaults, persistence (localStorage) and backup/restore.
import { defaultHealth } from './health.js';
const KEY = 'repmap-v1';

export function defaultState() {
  return {
    v: 1,
    onboarded: false,
    profile: {
      name: '',
      sex: 'male',
      age: 30,
      heightCm: 178,
      startWeightKg: 80,
      goalWeightKg: null,
      units: 'imperial',
      activity: 'moderate',
      goal: 'recomp',
      weeklyTarget: 4,
      theme: 'auto',
      glassMl: 237, // 8 oz
      bottleMl: 500, // 16.9 oz
    },
    lifts: [], // {id, date, ts, ex, name, muscle, secondary[], kind, sets:[{r,w,s}]}
    cardio: [], // {id, date, ts, type, min, km, int, kcal}
    water: [], // {id, date, ts, ml}
    weights: [], // {id, date, kg}
    meals: [], // {id, date, ts, name, kcal, protein, mealId}
    customEx: [],
    health: defaultHealth(), // Apple Fitness daily summaries + settings
    badges: {},
    fired: {},
    reminders: {
      on: false,
      workout: { on: true, days: [1, 2, 4, 5], time: '17:30' },
      water: { on: true, start: '09:00', end: '21:00', every: 120 },
      meals: { on: true, breakfast: '08:00', lunch: '12:30', snack: '15:30', dinner: '18:30' },
      refuel: { on: true },
      weigh: { on: true, days: [1, 4], time: '07:30' },
      motivate: { on: true, time: '07:00' },
      bedtime: { on: false, time: '22:00' },
    },
  };
}

/** Deep-merge saved data over defaults so new settings appear after updates. */
export function hydrate(saved) {
  const base = defaultState();
  if (!saved || typeof saved !== 'object') return base;
  const out = { ...base, ...saved };
  out.profile = { ...base.profile, ...(saved.profile || {}) };
  out.reminders = { ...base.reminders };
  for (const k of Object.keys(base.reminders)) {
    const b = base.reminders[k];
    const s = saved.reminders?.[k];
    out.reminders[k] = b && typeof b === 'object' ? { ...b, ...(s || {}) } : s ?? b;
  }
  for (const k of ['lifts', 'cardio', 'water', 'weights', 'meals', 'customEx']) {
    if (!Array.isArray(out[k])) out[k] = [];
  }
  const h = saved.health && typeof saved.health === 'object' ? saved.health : {};
  out.health = { ...base.health, ...h, days: h.days && typeof h.days === 'object' ? h.days : {} };
  if (!out.badges || typeof out.badges !== 'object') out.badges = {};
  if (!out.fired || typeof out.fired !== 'object') out.fired = {};
  return out;
}

export function load() {
  try {
    return hydrate(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return defaultState();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearAll() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
