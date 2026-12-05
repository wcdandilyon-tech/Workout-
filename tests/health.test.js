// Apple Fitness sync: parsing the RepMap Sync shortcut's text and saving it.
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  parseHealthText, toNumber, weightToKg, applyHealth, freshness, ringClosed, syncURL, TEMPLATE,
} from '../js/health.js';
import { defaultState, hydrate } from '../js/store.js';
import { activeDates, weekCount, exerciseMinutes, todayTargets } from '../js/stats.js';
import { dateKey, addDays, KG_PER_LB } from '../js/util.js';

const NOON = new Date(2026, 11, 5, 12, 0).getTime();
const TODAY = dateKey(new Date(NOON));

test('health: numbers in different regional formats', () => {
  assert.equal(toNumber('8,532', { integer: true }), 8532);
  assert.equal(toNumber('8.532', { integer: true }), 8532);
  assert.equal(toNumber('8 532', { integer: true }), 8532);
  assert.equal(toNumber('1,234,567'), 1234567);
  assert.equal(toNumber('412.6'), 412.6);
  assert.equal(toNumber('84,1'), 84.1);
  assert.equal(toNumber('1.234,5'), 1234.5);
  assert.equal(toNumber('1,234.5'), 1234.5);
  assert.equal(toNumber(''), null);
});

test('health: parses the shortcut text with plain values', () => {
  const text = 'RepMap Health\nsteps: 8532\nmove: 412.6\nexercise: 34\nweight: 184.2';
  const d = parseHealthText(text, { units: 'imperial' });
  assert.equal(d.steps, 8532);
  assert.equal(d.move, 413);
  assert.equal(d.exercise, 34);
  assert.ok(Math.abs(d.weightKg - 184.2 * KG_PER_LB) < 0.001);
});

test('health: handles units, thousands separators and kJ', () => {
  const d = parseHealthText('Steps: 12,045 count\nActive Energy: 1,700 kJ\nExercise Minutes: 41 min\nWeight: 83.4 kg', { units: 'imperial' });
  assert.equal(d.steps, 12045);
  assert.equal(d.move, Math.round(1700 / 4.184));
  assert.equal(d.exercise, 41);
  assert.equal(d.weightKg, 83.4);
});

test('health: adds up list values and treats empty values as zero', () => {
  // Without "Group By Day" Shortcuts lists every sample on its own line.
  const d = parseHealthText('RepMap Health\nsteps: 1200\n800\n300\nmove: \nexercise:\nweight: ');
  assert.equal(d.steps, 2300);
  assert.equal(d.move, 0);
  assert.equal(d.exercise, 0);
  assert.equal(d.weightKg, undefined);
});

test('health: ignores text that is not from the shortcut', () => {
  assert.equal(parseHealthText('Buy milk and eggs'), null);
  assert.equal(parseHealthText(''), null);
  assert.equal(parseHealthText(null), null);
  assert.equal(parseHealthText('note: call mum at 5'), null);
  // out-of-range values are dropped
  assert.equal(parseHealthText('steps: 9999999\nexercise: 5000'), null);
});

test('health: weight without a unit follows app units, sanity-checked', () => {
  assert.ok(Math.abs(weightToKg(180, '', 'imperial') - 180 * KG_PER_LB) < 1e-9);
  assert.equal(weightToKg(82, '', 'metric'), 82);
  // Health app in kg but RepMap in lb: 82 "lb" would be 37 kg, far from the last 81 kg weigh-in
  assert.equal(weightToKg(82, '', 'imperial', 81), 82);
  // Health app in lb but RepMap in kg
  assert.ok(Math.abs(weightToKg(180, '', 'metric', 81) - 180 * KG_PER_LB) < 1e-9);
  // a real change stays in the app's units
  assert.ok(Math.abs(weightToKg(175, '', 'imperial', 81) - 175 * KG_PER_LB) < 1e-9);
});

test('health: hydrate adds Apple Fitness defaults to old saves', () => {
  const s = hydrate({ onboarded: true, profile: { name: 'Jo' } });
  assert.deepEqual(s.health.days, {});
  assert.equal(s.health.countWorkouts, true);
  assert.equal(s.health.moveGoal, 500);
  const t = hydrate({ health: { moveGoal: 650, days: { [TODAY]: { exercise: 40 } } } });
  assert.equal(t.health.moveGoal, 650);
  assert.equal(t.health.stepGoal, 10000);
  assert.equal(t.health.days[TODAY].exercise, 40);
});

test('health: saving a sync adds a weigh-in only when none exists today', () => {
  const s = defaultState();
  const text = 'steps: 5000\nmove: 300\nexercise: 20\nweight: 80 kg';
  const r1 = applyHealth(s, parseHealthText(text), { text, now: NOON });
  assert.equal(r1.weight, 'added');
  assert.equal(s.weights.length, 1);
  assert.equal(s.weights[0].source, 'health');
  assert.deepEqual({ ...s.health.days[TODAY], at: 0 }, { steps: 5000, move: 300, exercise: 20, at: 0 });
  assert.equal(r1.ringJustClosed, false);

  // later sync: the Health weigh-in is updated, and the ring closes
  const text2 = 'steps: 9000\nmove: 520\nexercise: 35\nweight: 79.6 kg';
  const r2 = applyHealth(s, parseHealthText(text2), { text: text2, now: NOON + 3600000 });
  assert.equal(r2.weight, 'updated');
  assert.equal(s.weights[0].kg, 79.6);
  assert.equal(r2.ringJustClosed, true);

  // a weight typed into RepMap is never overwritten
  const m = defaultState();
  m.weights.push({ id: 'x', date: TODAY, kg: 81 });
  const r3 = applyHealth(m, parseHealthText('weight: 79 kg'), { now: NOON });
  assert.equal(r3.weight, null);
  assert.equal(m.weights[0].kg, 81);
});

test('health: an old clipboard copy from an earlier day is spotted', () => {
  const s = defaultState();
  const text = 'steps: 5000\nmove: 300';
  assert.equal(freshness(s, text, NOON), 'new');
  applyHealth(s, parseHealthText(text), { text, now: NOON });
  assert.equal(freshness(s, text, NOON + 60000), 'same');
  assert.equal(freshness(s, text, NOON + 86400000), 'old');
  assert.equal(freshness(s, 'steps: 6000\nmove: 340', NOON + 86400000), 'new');
});

test('health: a closed Exercise ring counts toward workout days (if enabled)', () => {
  const today = dateKey();
  const s = defaultState();
  s.health.days[today] = { exercise: 45, at: Date.now() };
  s.health.days[addDays(today, -1)] = { exercise: 12, at: Date.now() };
  assert.equal(ringClosed(s, today), true);
  assert.equal(activeDates(s).has(today), true);
  assert.equal(activeDates(s).has(addDays(today, -1)), false);
  assert.equal(weekCount(s), 1);
  // Exercise minutes raise the water goal, without double counting logged workouts
  assert.equal(exerciseMinutes(s, today), 45);
  const base = todayTargets(defaultState()).water;
  assert.ok(todayTargets(s).water > base);

  s.health.countWorkouts = false;
  assert.equal(ringClosed(s, today), false);
  assert.equal(activeDates(s).has(today), false);
});

test('health: shortcut URLs', () => {
  assert.equal(syncURL(), 'shortcuts://run-shortcut?name=RepMap%20Sync');
  const u = syncURL({ returnTo: 'https://example.com/app/?sync=1' });
  assert.ok(u.startsWith('shortcuts://x-callback-url/run-shortcut?name=RepMap%20Sync&x-success='));
  assert.ok(u.endsWith(encodeURIComponent('https://example.com/app/?sync=1')));
  // the template itself parses to nothing (no values yet)
  assert.equal(parseHealthText(TEMPLATE)?.steps, 0);
});
