// Train tab: tappable muscle map, exercise logger, cardio logger, today's session.
import { bodySvg, MUSCLES } from '../data/muscles.js';
import { exercisesFor, EXERCISE_BY_ID, CARDIO, CARDIO_BY_ID, INTENSITIES, cardioKcal } from '../data/exercises.js';
import {
  muscleStatus, weeklySets, volumeLevel, VOLUME_LABELS, RECOVERY_LABELS, byDate, lastLiftFor,
  isPR, liftVolume, latestWeightKg, dayCalories,
} from '../stats.js';
import { icon } from '../icons.js';
import { openSheet, closeSheet, refreshSheet, toast, confetti, vibrate } from '../ui.js';
import { esc, uid, dateKey, fmtNum, round, relTime } from '../util.js';

// ---------- helpers ----------

export function findExercise(state, id) {
  if (EXERCISE_BY_ID[id]) return EXERCISE_BY_ID[id];
  const c = state.customEx.find((x) => x.id === id);
  if (c) return c;
  if (id?.startsWith('quick-')) {
    const m = id.slice(6);
    return { id, name: `${MUSCLES[m]?.name || m} (quick log)`, primary: m, secondary: [], kind: 'body', equip: '', cue: '' };
  }
  return null;
}

export function muscleLevels(state, mode) {
  const out = {};
  if (mode === 'week') {
    const ws = weeklySets(state);
    for (const [m, n] of Object.entries(ws)) out[m] = volumeLevel(n);
  } else {
    for (const [m, s] of Object.entries(muscleStatus(state))) out[m] = s.level;
  }
  return out;
}

/** Levels for a single day: primary muscles hot, secondary medium. */
export function dayLevels(state, date) {
  const out = {};
  for (const l of byDate(state.lifts, date)) {
    out[l.muscle] = 3;
    for (const m of l.secondary || []) out[m] = Math.max(out[m] || 0, 2);
  }
  return out;
}

export function fmtSet(set, kind, u) {
  if (kind === 'time') return `${set.s || 0}s`;
  const w = set.w ? `${fmtNum(u.toW(set.w), 1)} ${u.w}` : '';
  if (kind === 'body') return `${set.r || 0} reps${w ? ` +${w}` : ''}`;
  return `${set.r || 0} × ${w || 'bodyweight'}`;
}

export function legend(mode) {
  const labels = mode === 'week' ? VOLUME_LABELS : RECOVERY_LABELS;
  const order = mode === 'week' ? [0, 1, 2, 3] : [3, 2, 1, 0];
  return `<div class="legend" aria-label="Map legend">
    ${order.map((l) => `<span class="legend-item"><i class="swatch lvl-${l}"></i>${labels[l]}</span>`).join('')}
  </div>`;
}

// ---------- view ----------

export function render(ctx) {
  const { state, ui, u } = ctx;
  const today = dateKey();
  const levels = muscleLevels(state, ui.mapMode);
  const lifts = byDate(state.lifts, today).sort((a, b) => a.ts - b.ts);
  const cardio = byDate(state.cardio, today).sort((a, b) => a.ts - b.ts);
  const sets = lifts.reduce((s, l) => s + l.sets.length, 0);
  const vol = lifts.reduce((s, l) => s + liftVolume(l), 0);
  const cMin = cardio.reduce((s, c) => s + c.min, 0);
  const ready = readyIds(state);

  return `
  <header class="page-head">
    <div><h1>Train</h1><p class="sub">Tap a muscle to log it</p></div>
    <button class="btn btn-accent btn-sm" data-act="cardio">${icon('pulse')} Cardio</button>
  </header>

  <section class="card map-card">
    <div class="map-controls">
      <div class="seg seg-sm" role="tablist" aria-label="Body side">
        <button role="tab" aria-selected="${ui.view === 'front'}" data-act="view" data-v="front">Front</button>
        <button role="tab" aria-selected="${ui.view === 'back'}" data-act="view" data-v="back">Back</button>
      </div>
      <div class="seg seg-sm" role="tablist" aria-label="Map shows">
        <button role="tab" aria-selected="${ui.mapMode === 'recovery'}" data-act="mapmode" data-v="recovery">Recovery</button>
        <button role="tab" aria-selected="${ui.mapMode === 'week'}" data-act="mapmode" data-v="week">Last 7 days</button>
      </div>
    </div>
    <div class="map show-${ui.view}">
      <figure class="fig fig-front">${bodySvg('front', { levels, label: 'Front of body' })}<figcaption>Front</figcaption></figure>
      <figure class="fig fig-back">${bodySvg('back', { levels, label: 'Back of body' })}<figcaption>Back</figcaption></figure>
      <button class="flip-btn" data-act="view" data-v="${ui.view === 'front' ? 'back' : 'front'}" aria-label="Flip to ${ui.view === 'front' ? 'back' : 'front'}">${icon('flip')}</button>
    </div>
    ${legend(ui.mapMode)}
  </section>

  ${ready.length ? `
  <section class="card compact">
    <h3 class="card-title">${icon('bolt')} Fully recovered — ready to train</h3>
    <div class="chips">${ready.map((m) => `<button class="chip chip-btn" data-act="muscle" data-muscle="${m}">${MUSCLES[m].name}</button>`).join('')}</div>
  </section>` : ''}

  <section class="card">
    <h2>Today's session</h2>
    ${lifts.length || cardio.length ? `<p class="muted small session-sum">${[
      sets ? `${sets} sets` : '', vol ? `${fmtNum(u.toW(vol))} ${u.w} lifted` : '', cMin ? `${cMin} min cardio` : '',
    ].filter(Boolean).join(' · ')}</p>` : ''}
    ${!lifts.length && !cardio.length ? `
      <div class="empty">
        <p>Nothing logged yet today.</p>
        <p class="muted">Tap a muscle on the map, or log some cardio.</p>
      </div>` : ''}
    <div class="entries">
      ${lifts.map((l) => `
        <div class="entry">
          <button class="entry-main" data-act="edit-lift" data-id="${l.id}">
            <span class="entry-title">${esc(l.name)}</span>
            <span class="entry-sub">${MUSCLES[l.muscle]?.name || ''}${l.sets.length ? ' · ' + l.sets.map((s) => fmtSet(s, l.kind, u)).join(', ') : ''}</span>
          </button>
          <button class="icon-btn" data-act="del-lift" data-id="${l.id}" aria-label="Delete ${esc(l.name)}">${icon('trash')}</button>
        </div>`).join('')}
      ${cardio.map((c) => `
        <div class="entry">
          <div class="entry-main">
            <span class="entry-title">${CARDIO_BY_ID[c.type]?.name || 'Cardio'}</span>
            <span class="entry-sub">${c.min} min · ${INTENSITIES[c.int]}${c.km ? ` · ${fmtNum(u.toD(c.km), 2)} ${u.d}` : ''} · ~${c.kcal} cal</span>
          </div>
          <button class="icon-btn" data-act="del-cardio" data-id="${c.id}" aria-label="Delete cardio">${icon('trash')}</button>
        </div>`).join('')}
    </div>
    ${lifts.length || cardio.length ? `<p class="muted small">≈ ${fmtNum(dayCalories(state, today))} calories burned from training today</p>` : ''}
  </section>`;
}

function readyIds(state) {
  const st = muscleStatus(state);
  return ['chest', 'shoulders', 'lats', 'upperBack', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'abs']
    .filter((m) => st[m].level === 0).slice(0, 6);
}

// ---------- muscle sheet & logger ----------

function muscleSheetHtml(ctx) {
  const { state, ui, u } = ctx;
  const m = ui.muscle;
  const info = MUSCLES[m];
  const st = muscleStatus(state)[m];
  const ws = weeklySets(state)[m];
  const { primary, secondary } = exercisesFor(m, state.customEx);
  const last = (e) => {
    const l = lastLiftFor(state, e.id);
    return l ? `<span class="ex-last">Last: ${l.sets.map((s) => fmtSet(s, l.kind, u)).slice(0, 3).join(', ')}</span>` : '';
  };
  const row = (e) => `
    <button class="ex-row" data-act="pick-ex" data-id="${e.id}">
      <span class="ex-name">${esc(e.name)}</span>
      <span class="ex-meta">${esc(e.equip || '')}${e.primary !== m ? ` · mainly ${MUSCLES[e.primary]?.name}` : ''}</span>
      ${last(e)}
      ${icon('right', 'chev')}
    </button>`;
  return `
    <div class="sheet-head">
      <div>
        <h2>${info.name}</h2>
        <p class="sub"><i class="swatch lvl-${st.level}"></i>${RECOVERY_LABELS[st.level]}${st.ts ? ` · trained ${relTime(st.ts)}` : ''} · ${fmtNum(ws, 1)} sets in 7 days</p>
      </div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <button class="btn btn-ghost btn-block" data-act="quick-muscle">${icon('check')} Just mark ${info.name.toLowerCase()} as worked</button>
    <h3 class="list-title">Exercises</h3>
    <div class="ex-list">${primary.map(row).join('')}</div>
    ${secondary.length ? `<h3 class="list-title">Also works ${info.name.toLowerCase()}</h3><div class="ex-list">${secondary.map(row).join('')}</div>` : ''}
    <button class="btn btn-ghost btn-block" data-act="custom-ex">${icon('plus')} Add your own exercise</button>`;
}

function loggerHtml(ctx) {
  const { state, ui, u } = ctx;
  const d = ui.draft;
  const ex = findExercise(state, d.exId);
  const prev = lastLiftFor(state, ex.id, d.editTs ?? Infinity);
  const kind = ex.kind;
  const rows = d.sets.map((s, i) => `
    <div class="set-row">
      <span class="set-n">${i + 1}</span>
      ${kind === 'time' ? `
        <label class="field-sm"><input type="number" inputmode="numeric" min="0" data-set="${i}" data-field="s" value="${esc(s.s)}" placeholder="45" aria-label="Seconds, set ${i + 1}"><span>sec</span></label>
      ` : `
        <label class="field-sm"><input type="number" inputmode="numeric" min="0" data-set="${i}" data-field="r" value="${esc(s.r)}" placeholder="10" aria-label="Reps, set ${i + 1}"><span>reps</span></label>
        <label class="field-sm"><input type="number" inputmode="decimal" min="0" step="0.5" data-set="${i}" data-field="w" value="${esc(s.w)}" placeholder="${kind === 'body' ? '+0' : '0'}" aria-label="Weight, set ${i + 1}"><span>${kind === 'body' ? `+${u.w}` : u.w}</span></label>
      `}
      <button class="icon-btn" data-act="rm-set" data-i="${i}" aria-label="Remove set ${i + 1}">${icon('minus')}</button>
    </div>`).join('');
  return `
    <div class="sheet-head">
      <button class="icon-btn" data-act="back-to-muscle" aria-label="Back">${icon('left')}</button>
      <div class="grow"><h2>${esc(ex.name)}</h2>
        <p class="sub">${[ex.primary, ...(ex.secondary || [])].map((m) => MUSCLES[m]?.name).filter(Boolean).join(' · ')}</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    ${ex.cue ? `<p class="cue">${icon('info')} ${esc(ex.cue)}</p>` : ''}
    ${prev ? `<p class="muted small">Last time (${relTime(prev.ts)}): ${prev.sets.map((s) => fmtSet(s, prev.kind, u)).join(', ')}</p>` : ''}
    <div class="sets">${rows}</div>
    <button class="btn btn-ghost btn-block" data-act="add-set">${icon('plus')} Add set</button>
    <div class="rest-row">
      <span class="muted small">${icon('timer')} Rest timer</span>
      ${[60, 90, 120, 180].map((s) => `<button class="chip chip-btn" data-act="rest" data-sec="${s}">${s < 120 ? s + 's' : s / 60 + 'm'}</button>`).join('')}
    </div>
    <button class="btn btn-accent btn-block btn-lg" data-act="save-lift">${icon('check')} ${d.editId ? 'Update' : 'Save'} ${d.sets.length} set${d.sets.length === 1 ? '' : 's'}</button>
    ${d.editId ? `<button class="btn btn-danger-ghost btn-block" data-act="del-lift" data-id="${d.editId}">${icon('trash')} Delete this entry</button>` : ''}`;
}

function customHtml(ctx) {
  const c = ctx.ui.custom;
  return `
    <div class="sheet-head">
      <button class="icon-btn" data-act="back-to-muscle" aria-label="Back">${icon('left')}</button>
      <div class="grow"><h2>New exercise</h2></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <label class="field"><span>Name</span><input id="cx-name" value="${esc(c.name)}" placeholder="e.g. Landmine press" autocomplete="off"></label>
    <label class="field"><span>Main muscle</span>
      <select id="cx-muscle">${Object.entries(MUSCLES).map(([id, m]) => `<option value="${id}" ${id === c.muscle ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>
    <label class="field"><span>Type</span>
      <select id="cx-kind">
        <option value="weight">Weights (reps × load)</option>
        <option value="body">Bodyweight (reps)</option>
        <option value="time">Timed hold (seconds)</option>
      </select></label>
    <button class="btn btn-accent btn-block btn-lg" data-act="save-custom">${icon('check')} Save exercise</button>`;
}

function sheetHtml(ctx) {
  const mode = ctx.ui.sheetMode;
  if (mode === 'logger') return loggerHtml(ctx);
  if (mode === 'custom') return customHtml(ctx);
  return muscleSheetHtml(ctx);
}

export function openMuscle(ctx, muscle) {
  ctx.ui.muscle = muscle;
  ctx.ui.sheetMode = 'muscle';
  openSheet({ label: MUSCLES[muscle].name, render: () => sheetHtml(ctx), cls: 'tall' });
}

function startLogger(ctx, exId, edit = null) {
  const { state, u } = ctx;
  const ex = findExercise(state, exId);
  let sets;
  if (edit) {
    sets = edit.sets.map((s) => ({ r: s.r || '', w: s.w ? round(u.toW(s.w), 1) : '', s: s.s || '' }));
    if (!sets.length) sets = [{ r: '', w: '', s: '' }];
  } else {
    const prev = lastLiftFor(state, exId);
    sets = prev && prev.sets.length
      ? prev.sets.map((s) => ({ r: s.r || '', w: s.w ? round(u.toW(s.w), 1) : '', s: s.s || '' }))
      : [{ r: '', w: '', s: '' }, { r: '', w: '', s: '' }, { r: '', w: '', s: '' }];
  }
  ctx.ui.draft = { exId: ex.id, sets, editId: edit?.id || null, editTs: edit?.ts };
  ctx.ui.sheetMode = 'logger';
}

// ---------- cardio sheet ----------

function cardioHtml(ctx) {
  const { ui, u, state } = ctx;
  const c = ui.cardio;
  const type = CARDIO_BY_ID[c.type];
  const kcal = type ? cardioKcal(c.type, c.int, +c.min || 0, latestWeightKg(state)) : 0;
  const emoji = { walk: '🚶', run: '🏃', bike: '🚴', swim: '🏊', row: '🚣', elliptical: '⛷️', stairs: '🪜', hiit: '⚡', rope: '🪢', hike: '🥾', sports: '🏀', dance: '💃', yoga: '🧘', other: '❤️' };
  return `
    <div class="sheet-head">
      <div><h2>Log cardio</h2><p class="sub">Pick an activity</p></div>
      <button class="icon-btn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>
    <div class="cardio-grid">
      ${CARDIO.map((t) => `<button class="cardio-opt" aria-pressed="${c.type === t.id}" data-act="cardio-type" data-v="${t.id}"><span class="emo" aria-hidden="true">${emoji[t.id]}</span>${t.name}</button>`).join('')}
    </div>
    ${type ? `
      <div class="field"><span>Duration</span>
        <div class="stepper">
          <button class="icon-btn" data-act="cardio-min" data-d="-5" aria-label="5 minutes less">${icon('minus')}</button>
          <input id="cardio-min" type="number" inputmode="numeric" min="1" value="${esc(c.min)}" aria-label="Minutes">
          <span class="unit">min</span>
          <button class="icon-btn" data-act="cardio-min" data-d="5" aria-label="5 minutes more">${icon('plus')}</button>
        </div>
      </div>
      <div class="field"><span>Effort</span>
        <div class="seg seg-block">${INTENSITIES.map((n, i) => `<button aria-pressed="${c.int === i}" data-act="cardio-int" data-v="${i}">${n}</button>`).join('')}</div>
      </div>
      ${type.distance ? `<label class="field"><span>Distance (optional)</span>
        <div class="input-unit"><input id="cardio-dist" type="number" inputmode="decimal" min="0" step="0.1" value="${esc(c.dist)}" placeholder="0.0"><span>${u.d}</span></div></label>` : ''}
      <p class="kcal-est">≈ <strong id="cardio-kcal">${kcal}</strong> calories burned</p>
      <button class="btn btn-accent btn-block btn-lg" data-act="save-cardio">${icon('check')} Save ${type.name.toLowerCase()}</button>
    ` : ''}`;
}

export function openCardio(ctx) {
  ctx.ui.cardio = { type: null, min: 30, int: 1, dist: '' };
  openSheet({
    label: 'Log cardio',
    render: () => cardioHtml(ctx),
    mount: (body) => {
      const upd = () => {
        const c = ctx.ui.cardio;
        c.min = body.querySelector('#cardio-min')?.value ?? c.min;
        c.dist = body.querySelector('#cardio-dist')?.value ?? c.dist;
        const k = body.querySelector('#cardio-kcal');
        if (k && c.type) k.textContent = cardioKcal(c.type, c.int, +c.min || 0, latestWeightKg(ctx.state));
      };
      body.addEventListener('input', upd);
    },
  });
}

// ---------- actions ----------

export const actions = {
  view(ctx, el) { ctx.ui.view = el.dataset.v; ctx.render(); },
  mapmode(ctx, el) { ctx.ui.mapMode = el.dataset.v; ctx.render(); },
  muscle(ctx, el) { vibrate(10); openMuscle(ctx, el.dataset.muscle); },
  cardio(ctx) { openCardio(ctx); },

  'pick-ex'(ctx, el) { startLogger(ctx, el.dataset.id); refreshSheet({ keepScroll: false }); },
  'back-to-muscle'(ctx) {
    if (!ctx.ui.muscle) { closeSheet(); return; }
    ctx.ui.sheetMode = 'muscle';
    refreshSheet({ keepScroll: false });
  },
  'add-set'(ctx) {
    const s = ctx.ui.draft.sets;
    s.push({ ...(s[s.length - 1] || { r: '', w: '', s: '' }) });
    refreshSheet();
  },
  'rm-set'(ctx, el) {
    ctx.ui.draft.sets.splice(+el.dataset.i, 1);
    refreshSheet();
  },
  'save-lift'(ctx) {
    const { state, ui, u } = ctx;
    const d = ui.draft;
    const ex = findExercise(state, d.exId);
    const sets = d.sets
      .map((s) => ({ r: Math.max(0, Math.round(+s.r || 0)), w: s.w ? round(u.fromW(+s.w), 3) : 0, s: Math.max(0, Math.round(+s.s || 0)) }))
      .filter((s) => (ex.kind === 'time' ? s.s > 0 : s.r > 0));
    if (!sets.length) { toast(ex.kind === 'time' ? 'Enter how many seconds.' : 'Enter reps for at least one set.', { kind: 'warn' }); return; }
    const orig = d.editId ? state.lifts.find((l) => l.id === d.editId) : null;
    const entry = {
      id: orig?.id || uid(), date: orig?.date || dateKey(), ts: orig?.ts || Date.now(),
      ex: ex.id, name: ex.name, muscle: ex.primary, secondary: ex.secondary || [], kind: ex.kind, sets,
    };
    const pr = isPR(state, entry);
    if (orig) Object.assign(orig, entry); else state.lifts.push(entry);
    ctx.commit();
    if (ui.muscle) { ui.sheetMode = 'muscle'; refreshSheet({ keepScroll: false }); } else closeSheet();
    if (pr) {
      confetti();
      vibrate([30, 60, 30]);
      toast(`${ex.name}: ${sets.length} sets logged.`, { title: 'New personal record! 🏆', kind: 'win', ic: 'trophy', ms: 4500 });
    } else {
      toast(`${ex.name} — ${sets.length} set${sets.length === 1 ? '' : 's'} saved`, { kind: 'ok', ic: 'check' });
    }
  },
  'edit-lift'(ctx, el) {
    const l = ctx.state.lifts.find((x) => x.id === el.dataset.id);
    if (!l) return;
    ctx.ui.muscle = l.muscle;
    startLogger(ctx, l.ex, l);
    openSheet({ label: l.name, render: () => sheetHtml(ctx), cls: 'tall' });
  },
  'del-lift'(ctx, el) {
    const i = ctx.state.lifts.findIndex((x) => x.id === el.dataset.id);
    if (i < 0) return;
    const [removed] = ctx.state.lifts.splice(i, 1);
    ctx.commit();
    if (ctx.ui.draft?.editId === removed.id) closeSheet();
    toast(`Deleted ${removed.name}`, { ic: 'trash' });
  },
  'quick-muscle'(ctx) {
    const m = ctx.ui.muscle;
    ctx.state.lifts.push({
      id: uid(), date: dateKey(), ts: Date.now(), ex: `quick-${m}`, name: `${MUSCLES[m].name} (quick log)`,
      muscle: m, secondary: [], kind: 'body', sets: [],
    });
    ctx.commit();
    closeSheet();
    toast(`${MUSCLES[m].name} marked as worked`, { kind: 'ok', ic: 'check' });
  },
  'custom-ex'(ctx) {
    ctx.ui.custom = { name: '', muscle: ctx.ui.muscle || 'chest' };
    ctx.ui.sheetMode = 'custom';
    refreshSheet({ keepScroll: false });
  },
  'save-custom'(ctx) {
    const name = document.getElementById('cx-name').value.trim();
    if (!name) { toast('Give your exercise a name.', { kind: 'warn' }); return; }
    const ex = {
      id: `c-${uid()}`, name, primary: document.getElementById('cx-muscle').value, secondary: [],
      equip: 'Custom', kind: document.getElementById('cx-kind').value, cue: '',
    };
    ctx.state.customEx.push(ex);
    ctx.commit();
    startLogger(ctx, ex.id);
    refreshSheet({ keepScroll: false });
  },

  'cardio-type'(ctx, el) { ctx.ui.cardio.type = el.dataset.v; refreshSheet(); },
  'cardio-int'(ctx, el) { ctx.ui.cardio.int = +el.dataset.v; refreshSheet(); },
  'cardio-min'(ctx, el) {
    const c = ctx.ui.cardio;
    c.min = Math.max(5, (+document.getElementById('cardio-min').value || 0) + +el.dataset.d);
    c.dist = document.getElementById('cardio-dist')?.value ?? c.dist;
    refreshSheet();
  },
  'save-cardio'(ctx) {
    const { state, u } = ctx;
    const c = ctx.ui.cardio;
    const min = Math.round(+document.getElementById('cardio-min').value || 0);
    if (min <= 0) { toast('Enter how many minutes.', { kind: 'warn' }); return; }
    const dist = +(document.getElementById('cardio-dist')?.value || 0);
    const kcal = cardioKcal(c.type, c.int, min, latestWeightKg(state));
    state.cardio.push({ id: uid(), date: dateKey(), ts: Date.now(), type: c.type, min, km: dist ? round(u.fromD(dist), 3) : 0, int: c.int, kcal });
    ctx.commit();
    closeSheet();
    toast(`${CARDIO_BY_ID[c.type].name}: ${min} min · ~${kcal} cal`, { kind: 'ok', ic: 'pulse', title: 'Cardio logged' });
  },
  'del-cardio'(ctx, el) {
    const i = ctx.state.cardio.findIndex((x) => x.id === el.dataset.id);
    if (i < 0) return;
    ctx.state.cardio.splice(i, 1);
    ctx.commit();
    toast('Cardio entry deleted', { ic: 'trash' });
  },
};

/** Draft inputs update without re-rendering (keeps focus while typing). */
export function onInput(ctx, el) {
  if (el.dataset.set != null && ctx.ui.draft) {
    ctx.ui.draft.sets[+el.dataset.set][el.dataset.field] = el.value;
  }
}
