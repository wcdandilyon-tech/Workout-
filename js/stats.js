// Derived numbers computed from the saved logs. Pure functions of `state`.
import { MUSCLE_IDS } from './data/muscles.js';
import { addDays, dateKey, weekStart, daysBetween } from './util.js';
import { targets } from './nutrition.js';
import { healthDay, ringDates } from './health.js';

export const byDate = (list, date) => list.filter((x) => x.date === date);

export function latestWeightKg(state) {
  if (!state.weights.length) return state.profile.startWeightKg || 75;
  return [...state.weights].sort((a, b) => (a.date < b.date ? 1 : -1))[0].kg;
}

export function waterTotal(state, date) {
  return byDate(state.water, date).reduce((s, w) => s + w.ml, 0);
}

export function mealTotals(state, date) {
  return byDate(state.meals, date).reduce(
    (t, m) => ({ kcal: t.kcal + (m.kcal || 0), protein: t.protein + (m.protein || 0) }),
    { kcal: 0, protein: 0 },
  );
}

export function cardioMinutes(state, date) {
  return byDate(state.cardio, date).reduce((s, c) => s + c.min, 0);
}

/** Estimated training minutes for a day (cardio + ~3 min per lifting set). */
export function exerciseMinutes(state, date) {
  const sets = byDate(state.lifts, date).reduce((s, l) => s + Math.max(1, l.sets.length), 0);
  const logged = cardioMinutes(state, date) + sets * 3;
  // Apple's Exercise minutes usually include the workouts logged here, so take the larger.
  return Math.max(logged, healthDay(state, date)?.exercise || 0);
}

export function todayTargets(state, date = dateKey()) {
  return targets(state.profile, latestWeightKg(state), { exerciseMin: exerciseMinutes(state, date) });
}

// ---------- Strength ----------

export const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 15) / 30) : 0);

export function setVolume(set) {
  return (set.w || 0) * (set.r || 0);
}

export function liftVolume(lift) {
  return lift.sets.reduce((s, x) => s + setVolume(x), 0);
}

/** Best score for a lift entry (e1RM for loaded sets, reps or seconds otherwise). */
export function liftScore(lift) {
  let best = 0;
  for (const s of lift.sets) {
    const v = lift.kind === 'time' ? s.s || 0 : s.w > 0 ? e1rm(s.w, s.r) : s.r || 0;
    if (v > best) best = v;
  }
  return best;
}

/** Personal records per exercise, plus a chronological count of PRs broken. */
export function personalRecords(state) {
  const best = {};
  let broken = 0;
  const sorted = [...state.lifts].sort((a, b) => a.ts - b.ts);
  for (const l of sorted) {
    const score = liftScore(l);
    if (!score) continue;
    const prev = best[l.ex];
    if (!prev || score > prev.score) {
      if (prev) broken++;
      const top = l.sets.reduce((a, s) => (liftScore({ kind: l.kind, sets: [s] }) > liftScore({ kind: l.kind, sets: [a] }) ? s : a), l.sets[0]);
      best[l.ex] = { ex: l.ex, name: l.name, kind: l.kind, score, set: top, date: l.date, muscle: l.muscle };
    }
  }
  return { best, broken };
}

/** Would this new entry beat the existing record for its exercise? */
export function isPR(state, entry) {
  const score = liftScore(entry);
  if (!score) return false;
  const prev = state.lifts.filter((l) => l.ex === entry.ex && l.id !== entry.id);
  if (!prev.length) return false;
  return score > Math.max(...prev.map(liftScore));
}

/** Most recent previous log for an exercise (to prefill and show "last time"). */
export function lastLiftFor(state, exId, beforeTs = Infinity) {
  let last = null;
  for (const l of state.lifts) if (l.ex === exId && l.ts < beforeTs && (!last || l.ts > last.ts)) last = l;
  return last;
}

// ---------- Muscles ----------

/**
 * Recovery status per muscle from hours since last trained.
 * level 3 = trained in the last 24h, 2 = 24–48h, 1 = 48–72h, 0 = ready.
 */
export function muscleStatus(state, now = Date.now()) {
  const last = {};
  for (const l of state.lifts) {
    for (const m of [l.muscle, ...(l.secondary || [])]) {
      if (!last[m] || l.ts > last[m]) last[m] = l.ts;
    }
  }
  const out = {};
  for (const id of MUSCLE_IDS) {
    const ts = last[id];
    const hours = ts ? (now - ts) / 3600000 : Infinity;
    const level = hours < 24 ? 3 : hours < 48 ? 2 : hours < 72 ? 1 : 0;
    out[id] = { ts: ts || null, hours, level };
  }
  return out;
}

export const RECOVERY_LABELS = ['Ready to train', 'Almost recovered', 'Recovering', 'Worked in last 24h'];

/** Sets per muscle over the 7 days ending `endDate` (secondary muscles count half). */
export function weeklySets(state, endDate = dateKey()) {
  const start = addDays(endDate, -6);
  const sets = Object.fromEntries(MUSCLE_IDS.map((m) => [m, 0]));
  for (const l of state.lifts) {
    if (l.date < start || l.date > endDate) continue;
    const n = Math.max(1, l.sets.length);
    sets[l.muscle] = (sets[l.muscle] || 0) + n;
    for (const m of l.secondary || []) sets[m] = (sets[m] || 0) + n / 2;
  }
  return sets;
}

/** 0 = none, 1 = 1–4 sets, 2 = 5–9 sets, 3 = 10+ sets (the growth zone). */
export function volumeLevel(sets) {
  if (sets <= 0) return 0;
  if (sets < 5) return 1;
  if (sets < 10) return 2;
  return 3;
}

export const VOLUME_LABELS = ['Not trained', '1–4 sets', '5–9 sets', '10+ sets'];

// ---------- Consistency ----------

export function activeDates(state) {
  const s = new Set();
  for (const l of state.lifts) s.add(l.date);
  for (const c of state.cardio) s.add(c.date);
  for (const d of ringDates(state)) s.add(d); // closed Apple Exercise ring
  return s;
}

export function weekCount(state, date = dateKey()) {
  const start = weekStart(date);
  const end = addDays(start, 6);
  let n = 0;
  for (const d of activeDates(state)) if (d >= start && d <= end) n++;
  return n;
}

/** Consecutive weeks (Mon–Sun) that hit the weekly workout target. */
export function weekStreak(state, date = dateKey()) {
  const target = state.profile.weeklyTarget || 3;
  const dates = activeDates(state);
  const countWeek = (start) => {
    let n = 0;
    for (let i = 0; i < 7; i++) if (dates.has(addDays(start, i))) n++;
    return n;
  };
  let start = weekStart(date);
  let streak = countWeek(start) >= target ? 1 : 0; // current week counts once hit
  start = addDays(start, -7);
  for (let i = 0; i < 520; i++) {
    if (countWeek(start) >= target) { streak++; start = addDays(start, -7); } else break;
  }
  return streak;
}

/** Consecutive active days ending today (or yesterday, so it is not "broken" before you train). */
export function dayStreak(state, date = dateKey()) {
  const dates = activeDates(state);
  let d = dates.has(date) ? date : addDays(date, -1);
  let n = 0;
  while (dates.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

export function waterStreak(state, date = dateKey()) {
  const goal = todayTargets(state, date).water;
  let d = waterTotal(state, date) >= goal ? date : addDays(date, -1);
  let n = 0;
  while (waterTotal(state, d) >= goal * 0.98 && n < 3650) { n++; d = addDays(d, -1); }
  return n;
}

// ---------- Weight ----------

export function weightSeries(state) {
  const pts = [...state.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  return pts.map((p, i) => {
    // trailing 7-day average of the entries inside the window
    const win = pts.slice(0, i + 1).filter((q) => daysBetween(q.date, p.date) < 7);
    const avg = win.reduce((s, q) => s + q.kg, 0) / win.length;
    return { date: p.date, kg: p.kg, avg, id: p.id };
  });
}

export function weightChange(state, days) {
  const s = weightSeries(state);
  if (s.length < 2) return null;
  const last = s[s.length - 1];
  const cutoff = addDays(last.date, -days);
  const ref = [...s].reverse().find((p) => p.date <= cutoff) || s[0];
  if (ref === last) return null;
  return last.avg - ref.avg;
}

// ---------- Cardio ----------

export function weeklyCardio(state, weeks = 8, date = dateKey()) {
  const out = [];
  let start = weekStart(date);
  for (let i = 0; i < weeks; i++) {
    const end = addDays(start, 6);
    const min = state.cardio.filter((c) => c.date >= start && c.date <= end).reduce((s, c) => s + c.min, 0);
    out.unshift({ start, min });
    start = addDays(start, -7);
  }
  return out;
}

export function dayCalories(state, date) {
  return byDate(state.cardio, date).reduce((s, c) => s + (c.kcal || 0), 0)
    + Math.round(byDate(state.lifts, date).reduce((s, l) => s + Math.max(1, l.sets.length), 0) * 8);
}
