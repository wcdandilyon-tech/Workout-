// Unit tests for the pure logic modules. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';

import { defaultState, hydrate } from '../js/store.js';
import { targets, bmi } from '../js/nutrition.js';
import {
  muscleStatus, weeklySets, weekStreak, dayStreak, isPR, personalRecords, weightSeries,
  waterTotal, e1rm, volumeLevel,
} from '../js/stats.js';
import { buildSchedule, buildICS, mealIdea } from '../js/reminders.js';
import { checkBadges } from '../js/badges.js';
import { dateKey, addDays, weekStart, units, daysBetween } from '../js/util.js';
import { cardioKcal, exercisesFor, EXERCISES } from '../js/data/exercises.js';
import { MUSCLE_IDS, BODY_PATHS, bodySvg } from '../js/data/muscles.js';

const HOUR = 3600000;

function lift(over = {}) {
  return {
    id: Math.random().toString(36).slice(2), date: dateKey(), ts: Date.now(),
    ex: 'bench', name: 'Barbell bench press', muscle: 'chest', secondary: ['triceps', 'shoulders'],
    kind: 'weight', sets: [{ r: 10, w: 60, s: 0 }], ...over,
  };
}

test('dates: week starts on Monday and day math works', () => {
  assert.equal(weekStart('2026-12-02'), '2026-11-30'); // Wed -> Mon
  assert.equal(weekStart('2026-11-30'), '2026-11-30');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-11-25', '2026-12-02'), 7);
});

test('units convert both ways', () => {
  const u = units('imperial');
  assert.equal(Math.round(u.toW(100)), 220);
  assert.ok(Math.abs(u.fromW(u.toW(80)) - 80) < 1e-9);
  assert.equal(Math.round(u.toV(500) * 10) / 10, 16.9);
  assert.equal(units('metric').toW(80), 80);
});

test('targets: sensible calories, protein and water', () => {
  const p = { ...defaultState().profile, sex: 'male', age: 30, heightCm: 180, activity: 'moderate', goal: 'maintain' };
  const t = targets(p, 80);
  // Mifflin-St Jeor: 10*80 + 6.25*180 - 5*30 + 5 = 1780; * 1.55 = 2759
  assert.equal(t.tdee, 2759);
  assert.equal(t.kcal, 2760);
  assert.equal(t.protein, 110); // 1.4 g/kg rounded to 5
  assert.equal(t.water, 2800);

  const lose = targets({ ...p, goal: 'lose', goalWeightKg: 70 }, 80);
  assert.ok(lose.kcal < t.kcal);
  assert.equal(lose.protein, 140); // 2 g/kg of goal weight
  assert.ok(targets(p, 80, { exerciseMin: 60 }).water > t.water);

  const small = targets({ ...p, sex: 'female', age: 60, heightCm: 150, activity: 'sedentary', goal: 'lose' }, 45);
  assert.equal(small.kcal, 1200); // never below the floor
  assert.ok(bmi(80, 180) > 24 && bmi(80, 180) < 25);
});

test('muscle recovery levels follow hours since training', () => {
  const s = defaultState();
  const now = Date.now();
  s.lifts.push(lift({ ts: now - 2 * HOUR }));
  s.lifts.push(lift({ ex: 'squat', muscle: 'quads', secondary: [], ts: now - 30 * HOUR }));
  s.lifts.push(lift({ ex: 'rdl', muscle: 'hamstrings', secondary: [], ts: now - 60 * HOUR }));
  const st = muscleStatus(s, now);
  assert.equal(st.chest.level, 3);
  assert.equal(st.triceps.level, 3); // secondary muscles count too
  assert.equal(st.quads.level, 2);
  assert.equal(st.hamstrings.level, 1);
  assert.equal(st.calves.level, 0);
});

test('weekly sets give secondary muscles half credit', () => {
  const s = defaultState();
  s.lifts.push(lift({ sets: [{ r: 10, w: 60 }, { r: 8, w: 60 }, { r: 8, w: 60 }, { r: 6, w: 60 }] }));
  s.lifts.push(lift({ date: addDays(dateKey(), -10) })); // outside the window
  const ws = weeklySets(s);
  assert.equal(ws.chest, 4);
  assert.equal(ws.triceps, 2);
  assert.equal(volumeLevel(ws.chest), 1);
  assert.equal(volumeLevel(12), 3);
});

test('streaks: days and weeks', () => {
  const s = defaultState();
  s.profile.weeklyTarget = 2;
  const today = '2026-12-02';
  for (const d of ['2026-12-01', '2026-11-30', '2026-11-24', '2026-11-26', '2026-11-17', '2026-11-18']) {
    s.lifts.push(lift({ date: d }));
  }
  assert.equal(dayStreak(s, today), 2); // yesterday + the day before, today not yet trained
  assert.equal(weekStreak(s, today), 3);
});

test('personal records and PR detection', () => {
  const s = defaultState();
  s.lifts.push(lift({ ts: 1, sets: [{ r: 5, w: 100 }] }));
  s.lifts.push(lift({ ts: 2, sets: [{ r: 5, w: 105 }] }));
  const { best, broken } = personalRecords(s);
  assert.equal(broken, 1);
  assert.equal(best.bench.set.w, 105);
  assert.equal(isPR(s, lift({ ts: 3, sets: [{ r: 5, w: 100 }] })), false);
  assert.equal(isPR(s, lift({ ts: 3, sets: [{ r: 8, w: 105 }] })), true);
  assert.ok(e1rm(100, 5) > 116 && e1rm(100, 5) < 117);
});

test('weight series uses a trailing 7-day average', () => {
  const s = defaultState();
  s.weights = [
    { id: 'a', date: '2026-11-01', kg: 80 },
    { id: 'b', date: '2026-11-02', kg: 82 },
    { id: 'c', date: '2026-11-20', kg: 78 },
  ];
  const ws = weightSeries(s);
  assert.equal(ws[1].avg, 81);
  assert.equal(ws[2].avg, 78); // earlier entries fell out of the window
});

test('schedule: workout reminders only on chosen days and skipped once trained', () => {
  const s = defaultState();
  s.reminders.workout.days = [3]; // Wednesday
  const wed = '2026-12-02';
  const thu = '2026-12-03';
  assert.ok(buildSchedule(s, wed).some((i) => i.type === 'workout'));
  assert.ok(!buildSchedule(s, thu).some((i) => i.type === 'workout'));
  s.lifts.push(lift({ date: wed }));
  assert.ok(!buildSchedule(s, wed, { live: true }).some((i) => i.type === 'workout'));
});

test('schedule: water reminders stop once the goal is met', () => {
  const s = defaultState();
  const d = dateKey();
  const before = buildSchedule(s, d, { live: true }).filter((i) => i.type === 'water');
  assert.equal(before.length, 7); // 9:00 to 21:00 every 2h
  assert.match(before[0].body, /of \d+ oz/);
  s.water.push({ id: 'w', date: d, ts: Date.now(), ml: 6000 });
  assert.equal(waterTotal(s, d), 6000);
  assert.equal(buildSchedule(s, d, { live: true }).filter((i) => i.type === 'water').length, 0);
});

test('meal ideas match the goal and slot', () => {
  for (const goal of ['build', 'lose', 'recomp', 'maintain']) {
    for (const slot of ['breakfast', 'lunch', 'dinner', 'snack', 'pre', 'post']) {
      const m = mealIdea(goal, slot, '2026-12-02');
      assert.ok(m, `${goal}/${slot}`);
      assert.ok(m.meals.includes(slot));
    }
  }
});

test('calendar export is valid iCalendar with alarms', () => {
  const s = defaultState();
  const ics = buildICS(s, { days: 7, start: '2030-01-07', types: ['workout', 'meal', 'water'] });
  const lines = ics.split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  const begins = (ics.match(/BEGIN:VEVENT/g) || []).length;
  assert.equal(begins, (ics.match(/END:VEVENT/g) || []).length);
  assert.equal(begins, (ics.match(/BEGIN:VALARM/g) || []).length);
  // 4 workout days in a Mon-Sun week + 4 meals/day * 7 + 7 recurring water slots
  assert.equal(begins, 4 + 28 + 7);
  assert.ok(ics.includes('RRULE:FREQ=DAILY;COUNT=7'));
  assert.ok(!ics.includes('Weigh-in')); // not selected
  for (const l of lines) assert.ok(new TextEncoder().encode(l).length <= 75, `line too long: ${l}`);
});

test('hydrate keeps saved data and fills in new defaults', () => {
  const saved = { profile: { name: 'Sam' }, lifts: [lift()], reminders: { water: { every: 60 } } };
  const s = hydrate(saved);
  assert.equal(s.profile.name, 'Sam');
  assert.equal(s.profile.units, 'imperial');
  assert.equal(s.lifts.length, 1);
  assert.equal(s.reminders.water.every, 60);
  assert.equal(s.reminders.water.start, '09:00');
  assert.ok(Array.isArray(hydrate(null).weights));
});

test('badges unlock once', () => {
  const s = defaultState();
  assert.equal(checkBadges(s).length, 0);
  s.lifts.push(lift());
  const fresh = checkBadges(s).map((b) => b.id);
  assert.ok(fresh.includes('first'));
  assert.equal(checkBadges(s).length, 0);
});

test('exercise library covers every muscle and references real muscles', () => {
  for (const m of MUSCLE_IDS) {
    const { primary, secondary } = exercisesFor(m);
    assert.ok(primary.length + secondary.length >= 3, `${m} has too few exercises`);
  }
  const ids = new Set();
  for (const e of EXERCISES) {
    assert.ok(!ids.has(e.id), `duplicate exercise id ${e.id}`);
    ids.add(e.id);
    assert.ok(MUSCLE_IDS.includes(e.primary), e.id);
    for (const m of e.secondary) assert.ok(MUSCLE_IDS.includes(m), `${e.id}: ${m}`);
  }
  assert.equal(cardioKcal('run', 1, 30, 80), Math.round(9.8 * 80 * 0.5));
});

test('body map draws every muscle on at least one side', () => {
  const drawn = new Set([...Object.keys(BODY_PATHS.front), ...Object.keys(BODY_PATHS.back)]);
  for (const m of MUSCLE_IDS) assert.ok(drawn.has(m), `${m} is not on the map`);
  const svg = bodySvg('front', { levels: { chest: 3 } });
  assert.match(svg, /class="muscle lvl-3" data-muscle="chest"/);
});
