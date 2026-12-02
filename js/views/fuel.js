// Fuel tab: daily targets, water, food log and goal-based meal ideas.
import { MEAL_SLOTS, FEEL_GOOD, SWAPS, GOALS } from '../data/foods.js';
import { waterTotal, mealTotals, todayTargets, byDate } from '../stats.js';
import { icon } from '../icons.js';
import { esc, dateKey, fmtNum, clamp } from '../util.js';
import { currentSlot, ideasFor, mealCard } from './today.js';

function meter(label, value, goal, unit, cls) {
  const pct = goal ? clamp((value / goal) * 100, 0, 100) : 0;
  const over = value > goal;
  return `
    <div class="meter ${cls}">
      <div class="meter-top"><span>${label}</span><span><strong>${fmtNum(value)}</strong> / ${fmtNum(goal)} ${unit}</span></div>
      <div class="meter-track" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${value}">
        <span class="meter-fill${over ? ' over' : ''}" style="width:${pct}%"></span>
      </div>
    </div>`;
}

export function render(ctx) {
  const { state, ui, u } = ctx;
  const p = state.profile;
  const today = dateKey();
  const t = todayTargets(state);
  const water = waterTotal(state, today);
  const food = mealTotals(state, today);
  const meals = byDate(state.meals, today).sort((a, b) => a.ts - b.ts);
  const waters = byDate(state.water, today);
  const slot = ui.fuelSlot || currentSlot(state);
  const ideas = ideasFor(p.goal, slot);
  const goal = GOALS[p.goal] || GOALS.maintain;
  const glasses = Math.round(water / (p.glassMl || 237));
  const glassGoal = Math.ceil(t.water / (p.glassMl || 237));

  return `
  <header class="page-head">
    <div><h1>Fuel</h1><p class="sub">Goal: ${esc(goal.name)}</p></div>
  </header>

  <section class="card">
    <div class="card-head"><h2>Today's targets</h2><button class="link" data-act="go" data-tab="me">Change goal ${icon('right')}</button></div>
    ${meter('Calories', food.kcal, t.kcal, 'cal', 'm-kcal')}
    ${meter('Protein', food.protein, t.protein, 'g', 'm-protein')}
    <div class="target-grid">
      <div><strong>${t.carbs} g</strong><span>carbs</span></div>
      <div><strong>${t.fat} g</strong><span>fat</span></div>
      <div><strong>${t.fiber} g</strong><span>fiber</span></div>
      <div><strong>${fmtNum(u.toV(t.water))} ${u.v}</strong><span>water</span></div>
    </div>
    <p class="muted small">${esc(goal.blurb)} Your estimated maintenance is about ${fmtNum(t.tdee)} calories a day.</p>
  </section>

  <section class="card water-card">
    <div class="card-head"><h2>${icon('drop')} Water</h2>${waters.length ? `<button class="link" data-act="water-undo">Undo last</button>` : ''}</div>
    <div class="water-main">
      <div class="water-num"><strong>${fmtNum(u.toV(water))}</strong><span>of ${fmtNum(u.toV(t.water))} ${u.v}</span></div>
      <div class="glasses" aria-label="${glasses} of ${glassGoal} glasses">
        ${Array.from({ length: Math.min(16, glassGoal) }, (_, i) => `<span class="glass${i < glasses ? ' full' : ''}"></span>`).join('')}
      </div>
    </div>
    <div class="meter-track water-track"><span class="meter-fill" style="width:${clamp((water / t.water) * 100, 0, 100)}%"></span></div>
    <div class="btn-row">
      <button class="btn btn-water" data-act="water-glass">${icon('plus')} Glass (${fmtNum(u.toV(p.glassMl || 237))} ${u.v})</button>
      <button class="btn btn-water-ghost" data-act="water-bottle">${icon('plus')} Bottle (${fmtNum(u.toV(p.bottleMl || 500), 1)} ${u.v})</button>
      <button class="btn btn-ghost" data-act="water-more" aria-label="Other amount">${icon('plus')} Other</button>
    </div>
    <p class="muted small">Your goal goes up automatically on training days.</p>
  </section>

  <section class="card">
    <div class="card-head"><h2>${icon('utensils')} Food today</h2><button class="btn btn-food btn-sm" data-act="log-meal">${icon('plus')} Log food</button></div>
    ${meals.length ? `<div class="entries">${meals.map((m) => `
      <div class="entry">
        <div class="entry-main"><span class="entry-title">${esc(m.name)}</span><span class="entry-sub">${m.kcal} cal · ${m.protein} g protein</span></div>
        <button class="icon-btn" data-act="del-meal" data-id="${m.id}" aria-label="Remove ${esc(m.name)}">${icon('trash')}</button>
      </div>`).join('')}</div>`
      : '<p class="muted">Nothing logged yet. Tap “I ate this” on any idea below, or log your own food.</p>'}
  </section>

  <section class="card">
    <h2>What to eat</h2>
    <p class="muted small">Picked for “${esc(goal.name.toLowerCase())}”. Macros are approximate.</p>
    <div class="seg seg-grid" role="tablist" aria-label="Meal">
      ${MEAL_SLOTS.map((s) => `<button role="tab" aria-selected="${slot === s.id}" data-act="fuel-slot" data-v="${s.id}">${s.name}</button>`).join('')}
    </div>
    ${slot === 'post' ? '<p class="note">After training: 20–40 g protein plus some carbs within a couple of hours.</p>' : ''}
    ${slot === 'pre' ? '<p class="note">Before training: easy-to-digest carbs 30–90 minutes before, keep fat and fiber low.</p>' : ''}
    <div class="meals">${ideas.slice(0, ui.moreIdeas ? 99 : 4).map((m) => mealCard(m)).join('')}</div>
    ${ideas.length > 4 && !ui.moreIdeas ? `<button class="btn btn-ghost btn-block" data-act="more-ideas">Show ${ideas.length - 4} more ideas</button>` : ''}
  </section>

  <section class="card">
    <details class="fold" ${ui.openFold === 'tips' ? 'open' : ''}>
      <summary><h2>${icon('sparkle')} Tips for your goal</h2></summary>
      <ul class="tips">${goal.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    </details>
  </section>

  <section class="card">
    <details class="fold">
      <summary><h2>${icon('heart')} Feel-good foods</h2></summary>
      <ul class="food-list">${FEEL_GOOD.map((f) => `<li><strong>${esc(f.name)}</strong><span>${esc(f.why)}</span></li>`).join('')}</ul>
    </details>
  </section>

  <section class="card">
    <details class="fold">
      <summary><h2>${icon('shuffle')} Smart swaps</h2></summary>
      <ul class="swaps">${SWAPS.map(([a, b]) => `<li><span class="from">${esc(a)}</span>${icon('right')}<span class="to">${esc(b)}</span></li>`).join('')}</ul>
    </details>
  </section>

  <p class="disclaimer">These are general wellness suggestions, not medical advice. Check with a doctor or dietitian if you have health conditions, are pregnant, or take medication.</p>`;
}

export const actions = {
  'fuel-slot'(ctx, el) { ctx.ui.fuelSlot = el.dataset.v; ctx.ui.moreIdeas = false; ctx.render(); },
  'more-ideas'(ctx) { ctx.ui.moreIdeas = true; ctx.render(); },
};
