// First-run setup: a few quick questions so targets and reminders fit you.
import { GOALS, ACTIVITY } from '../data/foods.js';
import { icon } from '../icons.js';
import { esc, uid, dateKey, round, units } from '../util.js';
import { toast } from '../ui.js';
import { targets } from '../nutrition.js';
import { actions as meActions } from './me.js';

const STEPS = 4;

export function render(ctx) {
  const { state, ui } = ctx;
  const p = state.profile;
  const u = units(p.units);
  const ob = ui.ob;
  const step = ob.step;
  const dots = Array.from({ length: STEPS }, (_, i) => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}"></span>`).join('');
  let body = '';

  if (step === 0) {
    body = `
      <div class="ob-hero">
        <div class="logo-big">${icon('dumbbell')}</div>
        <h1>Welcome to RepMap</h1>
        <p>Tap the muscles you train, track water and weight, get food ideas for your goals, and friendly reminders to keep you going.</p>
      </div>
      <label class="field"><span>What should we call you?</span><input id="ob-name" value="${esc(p.name)}" placeholder="First name" autocomplete="given-name"></label>
      <div class="field"><span>Units</span>
        <div class="seg seg-block">
          <button aria-pressed="${p.units !== 'metric'}" data-act="ob-units" data-v="imperial">lb · oz · ft</button>
          <button aria-pressed="${p.units === 'metric'}" data-act="ob-units" data-v="metric">kg · ml · cm</button>
        </div>
      </div>`;
  } else if (step === 1) {
    const ft = Math.floor(p.heightCm / 2.54 / 12);
    const inch = Math.round(p.heightCm / 2.54 - ft * 12);
    body = `
      <h2>About you</h2>
      <p class="muted">Used only to estimate your calories, protein and water. It stays on this device.</p>
      <div class="field"><span>Sex</span>
        <div class="seg seg-block">
          ${[['male', 'Male'], ['female', 'Female'], ['other', 'Skip']].map(([v, n]) => `<button aria-pressed="${p.sex === v}" data-act="ob-sex" data-v="${v}">${n}</button>`).join('')}
        </div>
      </div>
      <label class="field"><span>Age</span><input id="ob-age" type="number" inputmode="numeric" min="13" max="100" value="${p.age}"></label>
      ${u.imp ? `<div class="row-2">
        <label class="field"><span>Height (ft)</span><input id="ob-ft" type="number" inputmode="numeric" min="3" max="8" value="${ft}"></label>
        <label class="field"><span>Height (in)</span><input id="ob-in" type="number" inputmode="numeric" min="0" max="11" value="${inch}"></label>
      </div>` : `<label class="field"><span>Height (cm)</span><input id="ob-cm" type="number" inputmode="numeric" min="100" max="250" value="${round(p.heightCm)}"></label>`}
      <label class="field"><span>Current weight (${u.w})</span><input id="ob-weight" type="number" inputmode="decimal" step="0.1" value="${round(u.toW(ob.weightKg ?? p.startWeightKg), 1)}"></label>`;
  } else if (step === 2) {
    body = `
      <h2>What's your goal?</h2>
      <div class="goal-list">
        ${Object.entries(GOALS).map(([id, g]) => `
          <button class="goal-opt" aria-pressed="${p.goal === id}" data-act="ob-goal" data-v="${id}">
            <strong>${esc(g.name)}</strong><span>${esc(g.blurb)}</span>
          </button>`).join('')}
      </div>
      <div class="row-2">
        <label class="field"><span>Goal weight (${u.w})</span><input id="ob-goalw" type="number" inputmode="decimal" step="0.1" value="${p.goalWeightKg ? round(u.toW(p.goalWeightKg), 1) : ''}" placeholder="Optional"></label>
        <label class="field"><span>Workouts / week</span><input id="ob-target" type="number" inputmode="numeric" min="1" max="7" value="${p.weeklyTarget}"></label>
      </div>
      <label class="field"><span>Activity level</span>
        <select id="ob-activity">${ACTIVITY.map((a) => `<option value="${a.id}" ${p.activity === a.id ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>`;
  } else {
    const t = targets(p, ob.weightKg ?? p.startWeightKg);
    body = `
      <h2>You're all set${p.name ? `, ${esc(p.name)}` : ''}!</h2>
      <div class="ob-targets">
        <div><strong>${t.kcal.toLocaleString()}</strong><span>calories / day</span></div>
        <div><strong>${t.protein} g</strong><span>protein / day</span></div>
        <div><strong>${Math.round(u.toV(t.water))} ${u.v}</strong><span>water / day</span></div>
      </div>
      <div class="callout">
        ${icon('bell')}
        <div>
          <strong>Want reminders?</strong>
          <p class="muted small">Nudges to work out, drink water, eat well and stay motivated. You can fine-tune times later in the Me tab.</p>
          <button class="btn btn-accent btn-sm" data-act="ob-remind">${icon('bell')} Turn on reminders</button>
        </div>
      </div>`;
  }

  return `
    <div class="ob-card">
      <div class="ob-dots" aria-label="Step ${step + 1} of ${STEPS}">${dots}</div>
      ${body}
      <div class="ob-nav">
        ${step > 0 ? `<button class="btn btn-ghost" data-act="ob-back">${icon('left')} Back</button>` : '<span></span>'}
        ${step < STEPS - 1
          ? `<button class="btn btn-accent" data-act="ob-next">Next ${icon('right')}</button>`
          : `<button class="btn btn-accent" data-act="ob-finish">Let's go ${icon('right')}</button>`}
      </div>
    </div>`;
}

function readStep(ctx) {
  const { state, ui } = ctx;
  const p = state.profile;
  const u = units(p.units);
  const v = (id) => document.getElementById(id)?.value;
  if (ui.ob.step === 0) {
    p.name = (v('ob-name') || '').trim().slice(0, 40);
  } else if (ui.ob.step === 1) {
    p.age = Math.min(100, Math.max(13, Math.round(+v('ob-age') || 30)));
    if (u.imp) {
      const ft = +v('ob-ft') || 5;
      const inch = +v('ob-in') || 0;
      p.heightCm = round((ft * 12 + inch) * 2.54, 1);
    } else {
      p.heightCm = Math.min(250, Math.max(100, +v('ob-cm') || 170));
    }
    const w = +v('ob-weight');
    if (w > 20) ui.ob.weightKg = round(u.fromW(w), 3);
  } else if (ui.ob.step === 2) {
    const gw = +v('ob-goalw');
    p.goalWeightKg = gw > 20 ? round(u.fromW(gw), 3) : null;
    p.weeklyTarget = Math.min(7, Math.max(1, Math.round(+v('ob-target') || 4)));
    p.activity = v('ob-activity') || p.activity;
  }
}

export const actions = {
  'ob-next'(ctx) { readStep(ctx); ctx.ui.ob.step++; ctx.renderOnboarding(); },
  'ob-back'(ctx) { readStep(ctx); ctx.ui.ob.step--; ctx.renderOnboarding(); },
  'ob-units'(ctx, el) {
    readStep(ctx);
    ctx.state.profile.units = el.dataset.v;
    ctx.state.profile.glassMl = el.dataset.v === 'metric' ? 250 : 237;
    ctx.renderOnboarding();
  },
  'ob-sex'(ctx, el) { readStep(ctx); ctx.state.profile.sex = el.dataset.v; ctx.renderOnboarding(); },
  'ob-goal'(ctx, el) { readStep(ctx); ctx.state.profile.goal = el.dataset.v; ctx.renderOnboarding(); },
  async 'ob-remind'(ctx) {
    await meActions['reminders-on'](ctx);
    ctx.renderOnboarding();
  },
  'ob-finish'(ctx) {
    readStep(ctx);
    const { state, ui } = ctx;
    const kg = ui.ob.weightKg ?? state.profile.startWeightKg;
    state.profile.startWeightKg = kg;
    if (!state.weights.some((w) => w.date === dateKey())) state.weights.push({ id: uid(), date: dateKey(), kg });
    state.onboarded = true;
    ctx.commit();
    ctx.closeOnboarding();
    toast('Tap a muscle on the Train tab whenever you work out.', { title: 'Welcome to RepMap! 💪', kind: 'win', ms: 5000 });
  },
};
