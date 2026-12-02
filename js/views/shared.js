// Actions and sheets used on several tabs: water, weight and food logging.
import { icon } from '../icons.js';
import { openSheet, closeSheet, toast, confetti, refreshSheet } from '../ui.js';
import { esc, uid, dateKey, round, fmtNum } from '../util.js';
import { latestWeightKg, waterTotal, todayTargets } from '../stats.js';
import { MEALS } from '../data/foods.js';

export function addWater(ctx, ml) {
  const { state, u } = ctx;
  const today = dateKey();
  const before = waterTotal(state, today);
  const goal = todayTargets(state).water;
  state.water.push({ id: uid(), date: today, ts: Date.now(), ml: Math.round(ml) });
  ctx.commit();
  const after = before + ml;
  if (before < goal && after >= goal) {
    confetti();
    toast('You hit your water goal for today!', { title: 'Hydrated 💧', kind: 'win', ic: 'drop' });
  } else {
    toast(`+${fmtNum(u.toV(ml))} ${u.v} · ${fmtNum(u.toV(after))} of ${fmtNum(u.toV(goal))} ${u.v}`, { ic: 'drop', kind: 'water' });
  }
}

function weightSheetHtml(ctx) {
  const { state, u } = ctx;
  const today = dateKey();
  const existing = state.weights.find((w) => w.date === (ctx.ui.wDate || today));
  const val = ctx.ui.wVal ?? round(u.toW(existing?.kg || latestWeightKg(state)), 1);
  return `
    <div class="sheet-head">
      <div><h2>Log weight</h2><p class="sub">Weigh in the morning, after the bathroom, before eating — same time each day.</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="big-stepper">
      <button class="icon-btn lg" data-act="w-step" data-d="-${u.imp ? 0.2 : 0.1}" aria-label="Decrease">${icon('minus')}</button>
      <div class="big-input"><input id="w-val" type="number" inputmode="decimal" step="0.1" min="20" value="${esc(val)}" aria-label="Weight in ${u.w}"><span>${u.w}</span></div>
      <button class="icon-btn lg" data-act="w-step" data-d="${u.imp ? 0.2 : 0.1}" aria-label="Increase">${icon('plus')}</button>
    </div>
    <label class="field"><span>Date</span><input id="w-date" type="date" max="${today}" value="${esc(ctx.ui.wDate || today)}"></label>
    <button class="btn btn-accent btn-block btn-lg" data-act="save-weight">${icon('check')} Save weight</button>`;
}

export function openWeight(ctx) {
  ctx.ui.wVal = null;
  ctx.ui.wDate = null;
  openSheet({
    label: 'Log weight',
    render: () => weightSheetHtml(ctx),
    mount: (body) => {
      body.querySelector('#w-date').addEventListener('change', (e) => { ctx.ui.wDate = e.target.value; ctx.ui.wVal = null; refreshSheet(); });
    },
  });
}

function mealSheetHtml(ctx) {
  const { u } = ctx;
  const m = ctx.ui.mealDraft || {};
  return `
    <div class="sheet-head">
      <div><h2>Log food</h2><p class="sub">A rough estimate is fine — consistency matters more than precision.</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <label class="field"><span>What did you eat?</span><input id="m-name" value="${esc(m.name || '')}" placeholder="e.g. Chicken wrap" autocomplete="off"></label>
    <div class="row-2">
      <label class="field"><span>Calories</span><input id="m-kcal" type="number" inputmode="numeric" min="0" value="${esc(m.kcal || '')}" placeholder="450"></label>
      <label class="field"><span>Protein (g)</span><input id="m-protein" type="number" inputmode="numeric" min="0" value="${esc(m.protein || '')}" placeholder="30"></label>
    </div>
    <p class="muted small">Quick picks</p>
    <div class="chips">
      ${[['Protein shake', 150, 25], ['2 eggs', 150, 12], ['Chicken breast (5 oz)', 230, 43], ['Greek yogurt cup', 120, 15], ['Banana', 105, 1], ['Apple', 95, 0], ['Rice (1 cup)', 205, 4], ['Slice of pizza', 285, 12]]
        .map(([n, k, p]) => `<button class="chip chip-btn" data-act="meal-quick" data-n="${esc(n)}" data-k="${k}" data-p="${p}">${esc(n)}</button>`).join('')}
    </div>
    <button class="btn btn-accent btn-block btn-lg" data-act="save-meal">${icon('check')} Add to today</button>`;
}

export function openMealLog(ctx) {
  ctx.ui.mealDraft = {};
  openSheet({ label: 'Log food', render: () => mealSheetHtml(ctx) });
}

function waterSheetHtml(ctx) {
  const { u } = ctx;
  const presets = u.imp ? [4, 8, 12, 16.9, 20, 32] : [100, 250, 330, 500, 750, 1000];
  return `
    <div class="sheet-head">
      <div><h2>Add water</h2></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="chips chips-lg">${presets.map((p) => `<button class="chip chip-btn" data-act="water-preset" data-v="${p}">${p} ${u.v}</button>`).join('')}</div>
    <label class="field"><span>Custom amount</span><div class="input-unit"><input id="water-amt" type="number" inputmode="decimal" min="0" placeholder="${u.imp ? '10' : '300'}"><span>${u.v}</span></div></label>
    <button class="btn btn-water btn-block btn-lg" data-act="water-custom">${icon('drop')} Add water</button>`;
}

export const actions = {
  'water-glass'(ctx) { addWater(ctx, ctx.state.profile.glassMl || 237); },
  'water-bottle'(ctx) { addWater(ctx, ctx.state.profile.bottleMl || 500); },
  'water-more'(ctx) { openSheet({ label: 'Add water', render: () => waterSheetHtml(ctx) }); },
  'water-preset'(ctx, el) { closeSheet(); addWater(ctx, ctx.u.fromV(+el.dataset.v)); },
  'water-custom'(ctx) {
    const v = +document.getElementById('water-amt').value;
    if (!(v > 0)) { toast('Enter an amount.', { kind: 'warn' }); return; }
    closeSheet();
    addWater(ctx, ctx.u.fromV(v));
  },
  'water-undo'(ctx) {
    const today = dateKey();
    const mine = ctx.state.water.filter((w) => w.date === today).sort((a, b) => b.ts - a.ts)[0];
    if (!mine) return;
    ctx.state.water = ctx.state.water.filter((w) => w.id !== mine.id);
    ctx.commit();
    toast(`Removed ${fmtNum(ctx.u.toV(mine.ml))} ${ctx.u.v}`, { ic: 'drop' });
  },

  'log-weight'(ctx) { openWeight(ctx); },
  'w-step'(ctx, el) {
    const inp = document.getElementById('w-val');
    ctx.ui.wVal = round((+inp.value || 0) + +el.dataset.d, 1);
    inp.value = ctx.ui.wVal;
  },
  'save-weight'(ctx) {
    const { state, u } = ctx;
    const v = +document.getElementById('w-val').value;
    const date = document.getElementById('w-date').value || dateKey();
    if (!(v > 20 && v < 1000)) { toast('Enter a valid weight.', { kind: 'warn' }); return; }
    const kg = round(u.fromW(v), 3);
    const ex = state.weights.find((w) => w.date === date);
    if (ex) ex.kg = kg; else state.weights.push({ id: uid(), date, kg });
    ctx.commit();
    closeSheet();
    toast(`${fmtNum(v, 1)} ${u.w} saved`, { ic: 'scale', kind: 'ok', title: 'Weigh-in logged' });
  },
  'del-weight'(ctx, el) {
    ctx.state.weights = ctx.state.weights.filter((w) => w.id !== el.dataset.id);
    ctx.commit();
    toast('Weigh-in deleted', { ic: 'trash' });
  },

  'log-meal'(ctx) { openMealLog(ctx); },
  'meal-quick'(ctx, el) {
    document.getElementById('m-name').value = el.dataset.n;
    document.getElementById('m-kcal').value = el.dataset.k;
    document.getElementById('m-protein').value = el.dataset.p;
  },
  'save-meal'(ctx) {
    const name = document.getElementById('m-name').value.trim() || 'Food';
    const kcal = Math.round(+document.getElementById('m-kcal').value || 0);
    const protein = Math.round(+document.getElementById('m-protein').value || 0);
    if (!kcal && !protein) { toast('Add calories or protein.', { kind: 'warn' }); return; }
    ctx.state.meals.push({ id: uid(), date: dateKey(), ts: Date.now(), name, kcal, protein });
    ctx.commit();
    closeSheet();
    toast(`${name} added`, { ic: 'utensils', kind: 'ok' });
  },
  'ate-meal'(ctx, el) {
    const m = MEALS.find((x) => x.id === el.dataset.id);
    if (!m) return;
    ctx.state.meals.push({ id: uid(), date: dateKey(), ts: Date.now(), name: m.name, kcal: m.kcal, protein: m.protein, mealId: m.id });
    ctx.commit();
    const t = todayTargets(ctx.state);
    const eaten = ctx.state.meals.filter((x) => x.date === dateKey()).reduce((s, x) => s + x.protein, 0);
    toast(`${m.protein} g protein · ${eaten} of ${t.protein} g today`, { title: `${m.name} logged`, ic: 'utensils', kind: 'ok' });
  },
  'del-meal'(ctx, el) {
    ctx.state.meals = ctx.state.meals.filter((m) => m.id !== el.dataset.id);
    ctx.commit();
    toast('Food entry removed', { ic: 'trash' });
  },
};
