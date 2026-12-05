// Today tab: the daily dashboard.
import { bodySvg } from '../data/muscles.js';
import { MEALS, MEAL_SLOTS, GOALS } from '../data/foods.js';
import { quoteOfDay } from '../data/motivation.js';
import {
  waterTotal, mealTotals, todayTargets, weekCount, weekStreak, byDate, latestWeightKg,
  weightChange, dayCalories, liftVolume,
} from '../stats.js';
import { upcoming, goalTip } from '../reminders.js';
import { ring } from '../charts.js';
import { icon } from '../icons.js';
import { esc, dateKey, fmtDate, fmtNum, fmtTime, greeting } from '../util.js';
import { dayLevels } from './train.js';
import { todayCard as appleCard } from './apple.js';

/** Which meal slot makes sense right now. */
export function currentSlot(state, now = new Date()) {
  const today = dateKey(now);
  const lifts = byDate(state.lifts, today);
  if (lifts.length) {
    const last = Math.max(...lifts.map((l) => l.ts));
    const ateSince = state.meals.some((m) => m.ts > last);
    if (!ateSince && now.getTime() - last < 3 * 3600000) return 'post';
  }
  const h = now.getHours() + now.getMinutes() / 60;
  const wo = state.reminders.workout;
  const woMin = parseInt(wo.time, 10) + (parseInt(wo.time.split(':')[1], 10) || 0) / 60;
  const workoutDay = wo.on && wo.days.includes(now.getDay()) && !lifts.length;
  if (workoutDay && h >= woMin - 1.5 && h < woMin) return 'pre';
  if (h < 10.5) return 'breakfast';
  if (h < 14.5) return 'lunch';
  if (h < 17) return 'snack';
  if (h < 21) return 'dinner';
  return 'snack';
}

export function ideasFor(goal, slot) {
  const fit = MEALS.filter((m) => m.meals.includes(slot) && m.goals.includes(goal));
  return fit.length ? fit : MEALS.filter((m) => m.meals.includes(slot));
}

export function mealCard(m, { compact = false } = {}) {
  return `
    <article class="meal">
      <div class="meal-top">
        <h3>${esc(m.name)}</h3>
        <div class="macros"><span><strong>${m.kcal}</strong> cal</span><span><strong>${m.protein} g</strong> protein</span>${compact ? '' : `<span>${m.carbs} g carbs</span><span>${m.fat} g fat</span>`}</div>
      </div>
      <p class="meal-why">${esc(m.why)}</p>
      <details><summary>What's in it</summary><ul>${m.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></details>
      <button class="btn btn-food btn-sm" data-act="ate-meal" data-id="${m.id}">${icon('check')} I ate this</button>
    </article>`;
}

export function render(ctx) {
  const { state, ui, u } = ctx;
  const p = state.profile;
  const today = dateKey();
  const t = todayTargets(state);
  const water = waterTotal(state, today);
  const food = mealTotals(state, today);
  const wk = weekCount(state);
  const streak = weekStreak(state);
  const lifts = byDate(state.lifts, today);
  const cardio = byDate(state.cardio, today);
  const levels = dayLevels(state, today);
  const slot = currentSlot(state);
  const pool = ideasFor(p.goal, slot);
  const idea = pool[(ui.ideaSeed + today.length + new Date().getDate()) % pool.length];
  const slotName = MEAL_SLOTS.find((s) => s.id === slot).name;
  const next = upcoming(state).slice(0, 3);
  const wChange = weightChange(state, 7);
  const hasWeight = state.weights.length > 0;

  return `
  <header class="page-head">
    <div>
      <p class="eyebrow">${fmtDate(today, { weekday: true })}</p>
      <h1>${greeting()}${p.name ? `, ${esc(p.name)}` : ''}</h1>
    </div>
    <div class="streak" title="Weeks in a row hitting your workout goal">
      ${icon('flame')}<strong>${streak}</strong><span>wk streak</span>
    </div>
  </header>

  <section class="quote card">
    <p>“${esc(quoteOfDay(today))}”</p>
  </section>

  <section class="card rings-card">
    <button class="ring-box" data-act="water-glass" aria-label="Add a glass of water">
      <span class="ring-wrap">${ring(water, t.water, { cls: 'ring-water' })}<span class="ring-ic">${icon('drop')}</span></span>
      <span class="ring-val"><strong>${fmtNum(u.toV(water))}</strong> / ${fmtNum(u.toV(t.water))} ${u.v}</span>
      <span class="ring-label">Water · tap +1 glass</span>
    </button>
    <button class="ring-box" data-act="go" data-tab="fuel" aria-label="Protein today">
      <span class="ring-wrap">${ring(food.protein, t.protein, { cls: 'ring-food' })}<span class="ring-ic">${icon('utensils')}</span></span>
      <span class="ring-val"><strong>${food.protein}</strong> / ${t.protein} g</span>
      <span class="ring-label">Protein</span>
    </button>
    <button class="ring-box" data-act="go" data-tab="train" aria-label="Workouts this week">
      <span class="ring-wrap">${ring(wk, p.weeklyTarget, { cls: 'ring-train' })}<span class="ring-ic">${icon('dumbbell')}</span></span>
      <span class="ring-val"><strong>${wk}</strong> / ${p.weeklyTarget}</span>
      <span class="ring-label">Workouts this week</span>
    </button>
  </section>

  <section class="quick">
    <button class="quick-btn" data-act="go" data-tab="train">${icon('dumbbell')}<span>Workout</span></button>
    <button class="quick-btn" data-act="cardio">${icon('pulse')}<span>Cardio</span></button>
    <button class="quick-btn" data-act="log-weight">${icon('scale')}<span>Weight</span></button>
    <button class="quick-btn" data-act="log-meal">${icon('utensils')}<span>Food</span></button>
  </section>

  <section class="card stats-row">
    <button class="stat" data-act="log-weight">
      <span class="stat-label">Weight</span>
      <span class="stat-val">${hasWeight ? `${fmtNum(u.toW(latestWeightKg(state)), 1)} <small>${u.w}</small>` : '<small>Tap to log</small>'}</span>
      ${wChange != null ? `<span class="stat-delta ${deltaClass(wChange, p.goal)}">${wChange > 0 ? '+' : ''}${fmtNum(u.toW(wChange), 1)} ${u.w} this week</span>` : ''}
    </button>
    <button class="stat" data-act="go" data-tab="fuel">
      <span class="stat-label">Calories eaten</span>
      <span class="stat-val">${fmtNum(food.kcal)} <small>/ ${fmtNum(t.kcal)}</small></span>
      <span class="stat-delta">${food.kcal > t.kcal ? `${fmtNum(food.kcal - t.kcal)} over target` : `${fmtNum(t.kcal - food.kcal)} left`}</span>
    </button>
  </section>

  ${appleCard(ctx)}

  <section class="card">
    <div class="card-head">
      <h2>${slot === 'post' ? 'Refuel your gains' : `${slotName} idea`}</h2>
      <button class="icon-btn" data-act="shuffle-idea" aria-label="Show another idea">${icon('shuffle')}</button>
    </div>
    ${slot === 'post' ? '<p class="muted small">Nice work today. Get 20–40 g of protein in the next couple of hours to help your muscles recover.</p>' : ''}
    ${slot === 'pre' ? '<p class="muted small">Workout soon — something light with carbs 30–90 minutes before gives you energy.</p>' : ''}
    ${mealCard(idea, { compact: true })}
  </section>

  <section class="card">
    <div class="card-head"><h2>Today's training</h2>
      ${lifts.length || cardio.length ? `<button class="link" data-act="go" data-tab="train">Details ${icon('right')}</button>` : ''}</div>
    ${lifts.length || cardio.length ? `
      <div class="mini-maps">
        ${bodySvg('front', { levels, interactive: false, label: 'Muscles worked today, front' })}
        ${bodySvg('back', { levels, interactive: false, label: 'Muscles worked today, back' })}
      </div>
      <div class="mini-stats">
        <div><strong>${lifts.reduce((s, l) => s + l.sets.length, 0)}</strong><span>sets</span></div>
        <div><strong>${fmtNum(u.toW(lifts.reduce((s, l) => s + liftVolume(l), 0)))}</strong><span>${u.w} lifted</span></div>
        <div><strong>${cardio.reduce((s, c) => s + c.min, 0)}</strong><span>cardio min</span></div>
        <div><strong>${fmtNum(dayCalories(state, today))}</strong><span>cal burned</span></div>
      </div>` : `
      <div class="empty">
        <p>No workout logged yet.</p>
        <button class="btn btn-accent" data-act="go" data-tab="train">${icon('dumbbell')} Start a workout</button>
      </div>`}
  </section>

  <section class="card">
    <div class="card-head"><h2>Reminders</h2><button class="link" data-act="go" data-tab="me" data-anchor="reminders">Edit ${icon('right')}</button></div>
    ${!state.reminders.on ? `
      <div class="nudge">
        ${icon('bell')}
        <div><strong>Turn on reminders</strong><p class="muted small">Get nudges to work out, drink water, and eat well.</p></div>
        <button class="btn btn-accent btn-sm" data-act="go" data-tab="me" data-anchor="reminders">Set up</button>
      </div>` : next.length ? `
      <ul class="upcoming">${next.map((r) => `<li><span class="time">${fmtTime(r.time)}</span><span><strong>${esc(r.title)}</strong><span class="muted small">${esc(r.body)}</span></span></li>`).join('')}</ul>`
      : '<p class="muted">All done for today. Rest up!</p>'}
  </section>

  <section class="card tip-card">
    <h3 class="card-title">${icon('sparkle')} Tip for ${esc(GOALS[p.goal]?.name.toLowerCase() || 'today')}</h3>
    <p>${esc(goalTip(p.goal, today))}</p>
  </section>`;
}

function deltaClass(change, goal) {
  if (Math.abs(change) < 0.05) return '';
  const wantDown = goal === 'lose' || goal === 'recomp';
  const wantUp = goal === 'build';
  if ((wantDown && change < 0) || (wantUp && change > 0)) return 'good';
  if ((wantDown && change > 0) || (wantUp && change < 0)) return 'bad';
  return '';
}
export { deltaClass };

export const actions = {
  'shuffle-idea'(ctx) { ctx.ui.ideaSeed++; ctx.render(); },
};

