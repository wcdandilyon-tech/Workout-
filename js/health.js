// Apple Fitness / Apple Health link.
//
// Websites can't read Apple Health directly. Instead, an Apple Shortcut named
// "RepMap Sync" reads today's Move calories, Exercise minutes, steps and weight,
// and copies them as a small text block:
//
//   RepMap Health
//   steps: 8532
//   move: 412.6
//   exercise: 34
//   weight: 184.2
//
// RepMap reads that text from the clipboard (or from the x-success `result`
// parameter when the app runs in Safari). The functions here are pure (no DOM),
// so they can be unit tested.
import { dateKey, uid, round, KG_PER_LB, addDays } from './util.js';

export const SHORTCUT_NAME = 'RepMap Sync';
export const TEMPLATE = 'RepMap Health\nsteps: \nmove: \nexercise: \nweight: ';
export const EXERCISE_RING_MIN = 30;

export function defaultHealth() {
  return { days: {}, lastSync: 0, lastSig: '', lastSigDate: '', countWorkouts: true, moveGoal: 500, stepGoal: 10000 };
}

/** URL that runs the shortcut. In Safari, x-success brings the user back afterwards. */
export function syncURL({ returnTo = null } = {}) {
  const name = encodeURIComponent(SHORTCUT_NAME);
  if (!returnTo) return `shortcuts://run-shortcut?name=${name}`;
  return `shortcuts://x-callback-url/run-shortcut?name=${name}&x-success=${encodeURIComponent(returnTo)}`;
}

const KEYS = [
  ['steps', /^(steps?|step count)$/],
  ['move', /^(move|active( energy| calories)?|calories|energy)$/],
  ['exercise', /^(exercise( minutes| time)?)$/],
  ['weight', /^(weight|body ?mass)$/],
];

/** Turn "8,532" / "8 532" / "185.4" / "84,1" into a number. */
export function toNumber(token, { integer = false } = {}) {
  let t = String(token).replace(/[\s  ']/g, '');
  if (!t) return null;
  if (integer) t = t.replace(/[.,](?=\d{3}(\D|$))/g, '');
  const hasDot = t.includes('.');
  const hasComma = t.includes(',');
  if (hasDot && hasComma) {
    // the last separator is the decimal point
    if (t.lastIndexOf(',') > t.lastIndexOf('.')) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(/,/g, '');
  } else if (hasComma) {
    t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  } else if (hasDot && /^-?\d{1,3}(\.\d{3}){2,}$/.test(t)) {
    t = t.replace(/\./g, '');
  }
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
}

const NUM = /-?\d[\d.,   ]*\d|-?\d/;

function firstNumber(line, opts) {
  const m = String(line).match(NUM);
  return m ? toNumber(m[0].trim(), opts) : null;
}

/** Pick lb or kg for a weight. Uses the unit if shown, else the app's units, sanity-checked against the last known weight. */
export function weightToKg(value, line = '', unitPref = 'imperial', refKg = null) {
  if (/kg|kilo/i.test(line)) return value;
  if (/lb|pound/i.test(line)) return value * KG_PER_LB;
  if (/st\b|stone/i.test(line)) return value * 6.35029318;
  const primary = unitPref === 'metric' ? value : value * KG_PER_LB;
  const alt = unitPref === 'metric' ? value * KG_PER_LB : value;
  if (refKg > 0) {
    const off = (kg) => Math.abs(kg - refKg) / refKg;
    if (off(primary) > 0.25 && off(alt) < 0.15) return alt;
  }
  return primary;
}

/**
 * Parse the text copied by the Shortcut. Values that come back as lists (one
 * per line) are added up. Returns null when nothing usable is found.
 */
export function parseHealthText(text, { units = 'imperial', refKg = null } = {}) {
  if (!text || typeof text !== 'string') return null;
  const groups = {};
  let current = null;
  for (const raw of text.split(/\r?\n|\r/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([a-z][a-z ]*?)\s*[:=]\s*(.*)$/i);
    if (m) {
      const key = KEYS.find(([, re]) => re.test(m[1].trim().toLowerCase()));
      current = key ? key[0] : null;
      if (current) (groups[current] ||= []).push(m[2]);
    } else if (current) {
      groups[current].push(line); // continuation of a list value
    }
  }

  const out = {};
  const sum = (key, opts) => {
    const list = groups[key];
    if (!list) return null;
    if (list.every((l) => !l.trim())) return 0; // the shortcut found nothing today
    const vals = list.map((l) => firstNumber(l, opts)).filter((n) => n != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
  };

  const steps = sum('steps', { integer: true });
  if (steps != null && steps >= 0 && steps < 300000) out.steps = Math.round(steps);

  let move = sum('move');
  if (move && /kj/i.test(groups.move.join(' '))) move /= 4.184;
  if (move != null && move >= 0 && move < 20000) out.move = Math.round(move);

  const exercise = sum('exercise');
  if (exercise != null && exercise >= 0 && exercise <= 1440) out.exercise = Math.round(exercise);

  const wLine = (groups.weight || []).find((l) => firstNumber(l) != null);
  if (wLine) {
    const kg = weightToKg(firstNumber(wLine), wLine, units, refKg);
    if (kg > 20 && kg < 350) out.weightKg = round(kg, 3);
  }

  return Object.keys(out).length ? out : null;
}

/** Short fingerprint of the pasted text, used to spot an old copy left on the clipboard. */
export function signature(text) {
  const s = String(text).replace(/\s+/g, ' ').trim();
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** 'new' = fresh data, 'same' = already imported today, 'old' = left over from an earlier day. */
export function freshness(state, text, now = Date.now()) {
  const h = state.health;
  if (!h.lastSig || h.lastSig !== signature(text)) return 'new';
  return h.lastSigDate === dateKey(new Date(now)) ? 'same' : 'old';
}

/**
 * Save parsed Health data for today. Adds a weigh-in when there isn't one yet
 * today, and updates it if the earlier one also came from Apple Health.
 */
export function applyHealth(state, data, { text = '', now = Date.now() } = {}) {
  const date = dateKey(new Date(now));
  const h = state.health;
  const before = h.days[date] || {};
  const day = { ...before };
  for (const k of ['steps', 'move', 'exercise']) if (data[k] != null) day[k] = data[k];
  day.at = now;
  h.days[date] = day;
  h.lastSync = now;
  if (text) { h.lastSig = signature(text); h.lastSigDate = date; }

  let weight = null; // 'added' | 'updated' | null
  if (data.weightKg) {
    const existing = state.weights.find((w) => w.date === date);
    if (!existing) {
      state.weights.push({ id: uid(), date, kg: data.weightKg, source: 'health' });
      weight = 'added';
    } else if (existing.source === 'health' && Math.abs(existing.kg - data.weightKg) > 0.01) {
      existing.kg = data.weightKg;
      weight = 'updated';
    }
  }

  // keep about a year of daily summaries
  const cutoff = addDays(date, -400);
  for (const d of Object.keys(h.days)) if (d < cutoff) delete h.days[d];

  const ringNow = (day.exercise || 0) >= EXERCISE_RING_MIN;
  const ringBefore = (before.exercise || 0) >= EXERCISE_RING_MIN;
  return { date, day, weight, ringJustClosed: ringNow && !ringBefore };
}

export function healthDay(state, date) {
  return state.health?.days?.[date] || null;
}

/** Did Apple Fitness record a closed Exercise ring (30+ min) on this day? */
export function ringClosed(state, date) {
  if (!state.health || state.health.countWorkouts === false) return false;
  return (healthDay(state, date)?.exercise || 0) >= EXERCISE_RING_MIN;
}

/** Dates with a closed Exercise ring (when the user counts them as workouts). */
export function ringDates(state) {
  if (!state.health || state.health.countWorkouts === false) return [];
  return Object.entries(state.health.days)
    .filter(([, d]) => (d.exercise || 0) >= EXERCISE_RING_MIN)
    .map(([date]) => date);
}
