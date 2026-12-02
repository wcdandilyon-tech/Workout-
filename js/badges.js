// Achievements. Each badge has a test against the current state.
import {
  activeDates, personalRecords, weeklySets, weekCount, weekStreak, waterStreak,
  waterTotal, todayTargets, weightSeries, mealTotals, liftVolume, byDate,
} from './stats.js';
import { dateKey, addDays, weekStart } from './util.js';

const KG_5LB = 2.27;

export const BADGES = [
  { id: 'first', name: 'First rep', desc: 'Log your first workout', test: (s) => activeDates(s).size >= 1 },
  { id: 'w5', name: 'Warming up', desc: '5 workout days', test: (s) => activeDates(s).size >= 5 },
  { id: 'w10', name: 'Habit forming', desc: '10 workout days', test: (s) => activeDates(s).size >= 10 },
  { id: 'w25', name: 'Committed', desc: '25 workout days', test: (s) => activeDates(s).size >= 25 },
  { id: 'w50', name: 'Half century', desc: '50 workout days', test: (s) => activeDates(s).size >= 50 },
  { id: 'w100', name: 'Centurion', desc: '100 workout days', test: (s) => activeDates(s).size >= 100 },
  { id: 'pr1', name: 'Personal best', desc: 'Beat a previous lift', test: (s) => personalRecords(s).broken >= 1 },
  { id: 'pr10', name: 'Record breaker', desc: 'Set 10 personal records', test: (s) => personalRecords(s).broken >= 10 },
  { id: 'fullbody', name: 'Head to toe', desc: 'Train 12 muscle groups in one week', test: (s) => Object.values(weeklySets(s)).filter((v) => v >= 1).length >= 12 },
  { id: 'target', name: 'On target', desc: 'Hit your weekly workout goal', test: (s) => weekStreak(s) >= 1 || pastWeekHit(s) },
  { id: 'wk4', name: 'Month strong', desc: 'Hit your weekly goal 4 weeks in a row', test: (s) => weekStreak(s) >= 4 },
  { id: 'cardio10', name: 'Cardio club', desc: '10 cardio sessions', test: (s) => s.cardio.length >= 10 },
  { id: 'heart150', name: 'Heart smart', desc: '150 cardio minutes in one week', test: (s) => cardioWeekMax(s) >= 150 },
  { id: 'water1', name: 'Hydrated', desc: 'Hit your daily water goal', test: (s) => waterTotal(s, dateKey()) >= todayTargets(s).water || waterStreak(s) >= 1 },
  { id: 'water7', name: 'Well watered', desc: 'Hit your water goal 7 days in a row', test: (s) => waterStreak(s) >= 7 },
  { id: 'weigh7', name: 'Data driven', desc: 'Log your weight 7 times', test: (s) => s.weights.length >= 7 },
  { id: 'down5', name: 'Down 5', desc: 'Trend weight down 5 lb (2.3 kg)', test: (s) => trendDrop(s) >= KG_5LB },
  { id: 'protein5', name: 'Protein pro', desc: 'Hit your protein target on 5 days', test: (s) => proteinDays(s) >= 5 },
  { id: 'early', name: 'Early bird', desc: 'Work out before 8 AM', test: (s) => [...s.lifts, ...s.cardio].some((x) => new Date(x.ts).getHours() < 8) },
  { id: 'heavy', name: 'Heavy session', desc: 'Move 10,000 lb (4,536 kg) in one day', test: (s) => maxDayVolume(s) >= 4536 },
];

function pastWeekHit(s) {
  const target = s.profile.weeklyTarget || 3;
  let start = weekStart(dateKey());
  for (let i = 0; i < 104; i++) {
    start = addDays(start, -7);
    if (weekCount(s, start) >= target) return true;
  }
  return false;
}

function cardioWeekMax(s) {
  const byWeek = {};
  for (const c of s.cardio) {
    const w = weekStart(c.date);
    byWeek[w] = (byWeek[w] || 0) + c.min;
  }
  return Math.max(0, ...Object.values(byWeek));
}

function trendDrop(s) {
  const series = weightSeries(s);
  if (series.length < 2) return 0;
  const peak = Math.max(...series.map((p) => p.avg));
  return peak - series[series.length - 1].avg;
}

function proteinDays(s) {
  const days = new Set(s.meals.map((m) => m.date));
  const goal = todayTargets(s).protein;
  let n = 0;
  for (const d of days) if (mealTotals(s, d).protein >= goal) n++;
  return n;
}

function maxDayVolume(s) {
  const days = new Set(s.lifts.map((l) => l.date));
  let max = 0;
  for (const d of days) max = Math.max(max, byDate(s.lifts, d).reduce((t, l) => t + liftVolume(l), 0));
  return max;
}

/** Returns badges newly unlocked (and records them in state.badges). */
export function checkBadges(state) {
  const fresh = [];
  for (const b of BADGES) {
    if (state.badges[b.id]) continue;
    try {
      if (b.test(state)) {
        state.badges[b.id] = dateKey();
        fresh.push(b);
      }
    } catch { /* a badge test should never break the app */ }
  }
  return fresh;
}
