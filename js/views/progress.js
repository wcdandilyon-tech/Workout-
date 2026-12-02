// Progress tab: weight trend, consistency, muscle balance, cardio, PRs, badges, history.
import { MUSCLES, MUSCLE_IDS } from '../data/muscles.js';
import { CARDIO_BY_ID } from '../data/exercises.js';
import {
  weightSeries, weightChange, latestWeightKg, weeklySets, volumeLevel, weeklyCardio, activeDates,
  weekCount, weekStreak, dayStreak, waterStreak, personalRecords, byDate, liftVolume, e1rm,
} from '../stats.js';
import { bmi } from '../nutrition.js';
import { BADGES } from '../badges.js';
import { renderWeightChart, hBars, columns, heatmap } from '../charts.js';
import { icon } from '../icons.js';
import { esc, dateKey, addDays, weekStart, fmtDate, fmtNum, relDay } from '../util.js';
import { fmtSet } from './train.js';
import { deltaClass } from './today.js';

const RANGES = { '1m': 30, '3m': 90, '1y': 365, all: 100000 };

export function render(ctx) {
  const { state, ui, u } = ctx;
  const p = state.profile;
  const today = dateKey();
  const series = weightSeries(state);
  const last = series[series.length - 1];
  const first = series[0];
  const ch7 = weightChange(state, 7);
  const total = last && first && last !== first ? last.avg - first.avg : null;
  const toGoal = last && p.goalWeightKg ? p.goalWeightKg - last.avg : null;
  const b = bmi(latestWeightKg(state), p.heightCm);

  // consistency
  const dates = activeDates(state);
  const weeks = 12;
  const start = addDays(weekStart(today), -7 * (weeks - 1));
  const heatDays = [];
  for (let i = 0; i < weeks * 7; i++) {
    const d = addDays(start, i);
    const n = byDate(state.lifts, d).reduce((s, l) => s + Math.max(1, l.sets.length), 0) + byDate(state.cardio, d).length * 3;
    const level = n === 0 ? 0 : n < 6 ? 1 : n < 14 ? 2 : 3;
    heatDays.push({ date: d, level, future: d > today, tip: `${n ? 'Trained' : 'Rest day'}|${fmtDate(d, { weekday: true })}` });
  }

  // muscle balance
  const ws = weeklySets(state);
  const muscleItems = MUSCLE_IDS.map((m) => ({ label: MUSCLES[m].name, value: Math.round(ws[m] * 10) / 10, level: volumeLevel(ws[m]) }));

  // cardio
  const wc = weeklyCardio(state, 8).map((w, i, arr) => ({
    value: w.min, label: `Week of ${fmtDate(w.start)}`, short: i === arr.length - 1 ? 'This wk' : fmtDate(w.start).split(' ')[1],
  }));

  // PRs
  const { best } = personalRecords(state);
  const prs = Object.values(best).filter((r) => !r.ex.startsWith('quick-')).sort((a, b2) => (a.date < b2.date ? 1 : -1)).slice(0, 10);

  // history
  const histDays = [...dates].sort().reverse().slice(0, ui.histMore ? 60 : 10);

  const unlocked = BADGES.filter((x) => state.badges[x.id]).length;

  return `
  <header class="page-head"><div><h1>Progress</h1><p class="sub">Every log is a step forward</p></div></header>

  <section class="card">
    <div class="card-head"><h2>${icon('scale')} Weight</h2><button class="btn btn-weight btn-sm" data-act="log-weight">${icon('plus')} Log</button></div>
    <div class="stat-tiles">
      <div class="tile"><span class="stat-label">Now (${u.w})</span><span class="tile-val">${last ? fmtNum(u.toW(last.avg), 1) : '–'}</span></div>
      <div class="tile"><span class="stat-label">7 days</span><span class="tile-val ${ch7 != null ? deltaClass(ch7, p.goal) : ''}">${ch7 != null ? `${ch7 > 0 ? '+' : ''}${fmtNum(u.toW(ch7), 1)}` : '–'}</span></div>
      <div class="tile"><span class="stat-label">Total</span><span class="tile-val ${total != null ? deltaClass(total, p.goal) : ''}">${total != null ? `${total > 0 ? '+' : ''}${fmtNum(u.toW(total), 1)}` : '–'}</span></div>
      <div class="tile"><span class="stat-label">${toGoal != null ? 'To goal' : 'BMI'}</span><span class="tile-val">${toGoal != null ? `${toGoal > 0 ? '+' : ''}${fmtNum(u.toW(toGoal), 1)}` : b ? fmtNum(b, 1) : '–'}</span></div>
    </div>
    <div class="seg seg-sm" role="tablist" aria-label="Time range">
      ${Object.keys(RANGES).map((r) => `<button role="tab" aria-selected="${ui.wRange === r}" data-act="w-range" data-v="${r}">${r === 'all' ? 'All' : r.toUpperCase()}</button>`).join('')}
    </div>
    <div id="weight-chart" class="chart-box"></div>
    ${series.length ? `<div class="legend">
      <span class="legend-item"><i class="key key-dot"></i>Daily weigh-in</span>
      <span class="legend-item"><i class="key key-line"></i>7-day average</span>
      ${p.goalWeightKg ? `<span class="legend-item"><i class="key key-goal"></i>Goal ${fmtNum(u.toW(p.goalWeightKg), 1)} ${u.w}</span>` : ''}
    </div>` : ''}
    <p class="muted small chart-note">Daily weight jumps around with water and food. The 7-day average shows the real trend.</p>
    ${series.length ? `<details class="fold"><summary>All weigh-ins (${series.length})</summary>
      <div class="entries">${[...series].reverse().slice(0, 60).map((w) => `
        <div class="entry"><div class="entry-main"><span class="entry-title">${fmtNum(u.toW(w.kg), 1)} ${u.w}</span><span class="entry-sub">${fmtDate(w.date, { weekday: true, year: true })}</span></div>
        <button class="icon-btn" data-act="del-weight" data-id="${w.id}" aria-label="Delete weigh-in">${icon('trash')}</button></div>`).join('')}</div>
    </details>` : ''}
  </section>

  <section class="card">
    <h2>${icon('flame')} Consistency</h2>
    <div class="stat-tiles">
      <div class="tile"><span class="stat-label">This week</span><span class="tile-val">${weekCount(state)}<small> / ${p.weeklyTarget}</small></span></div>
      <div class="tile"><span class="stat-label">Weeks 🔥</span><span class="tile-val">${weekStreak(state)}</span></div>
      <div class="tile"><span class="stat-label">Days 🔥</span><span class="tile-val">${dayStreak(state)}</span></div>
      <div class="tile"><span class="stat-label">Water 💧</span><span class="tile-val">${waterStreak(state)}</span></div>
    </div>
    <p class="list-title">Last 12 weeks</p>
    <div class="heat-wrap">
      <div class="heat-days" aria-hidden="true"><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></div>
      ${heatmap(heatDays)}
    </div>
    <div class="legend"><span class="legend-item"><i class="swatch lvl-0"></i>Rest</span><span class="legend-item"><i class="swatch lvl-1"></i>Light</span><span class="legend-item"><i class="swatch lvl-2"></i>Solid</span><span class="legend-item"><i class="swatch lvl-3"></i>Big day</span></div>
  </section>

  <section class="card">
    <h2>${icon('dumbbell')} Muscle balance</h2>
    <p class="muted small">Sets per muscle in the last 7 days. About 10 sets a week per muscle is a great target for growth (the line).</p>
    ${hBars(muscleItems, { target: 10, unit: 'sets' })}
  </section>

  <section class="card">
    <h2>${icon('pulse')} Cardio minutes</h2>
    <p class="muted small">Health guidelines suggest at least 150 minutes of moderate cardio a week.</p>
    ${columns(wc, { target: 150, unit: 'min' })}
  </section>

  <section class="card">
    <h2>${icon('trophy')} Personal records</h2>
    ${prs.length ? `<div class="entries">${prs.map((r) => `
      <div class="entry"><div class="entry-main">
        <span class="entry-title">${esc(r.name)}</span>
        <span class="entry-sub">${fmtSet(r.set, r.kind, u)}${r.kind === 'weight' && r.set.w ? ` · est. 1-rep max ${fmtNum(u.toW(e1rm(r.set.w, r.set.r)))} ${u.w}` : ''} · ${relDay(r.date)}</span>
      </div></div>`).join('')}</div>`
      : '<p class="muted">Log some lifts and your best sets will show up here. Beat them to earn a PR!</p>'}
  </section>

  <section class="card">
    <div class="card-head"><h2>${icon('star')} Badges</h2><span class="muted">${unlocked} / ${BADGES.length}</span></div>
    <div class="badges">
      ${BADGES.map((x) => {
        const got = state.badges[x.id];
        return `<div class="badge${got ? ' got' : ''}" tabindex="0" data-tip="${esc(x.name)}|${esc(x.desc)}${got ? `|Earned ${esc(fmtDate(got))}` : ''}">
          <span class="badge-ic">${icon(got ? 'star' : 'trophy')}</span>
          <span class="badge-name">${esc(x.name)}</span>
        </div>`;
      }).join('')}
    </div>
  </section>

  <section class="card">
    <h2>${icon('calendar')} History</h2>
    ${histDays.length ? histDays.map((d) => {
      const ls = byDate(state.lifts, d);
      const cs = byDate(state.cardio, d);
      const vol = ls.reduce((s, l) => s + liftVolume(l), 0);
      return `<details class="hist">
        <summary><span><strong>${relDay(d)}</strong> <span class="muted small">${fmtDate(d, { weekday: true })}</span></span>
          <span class="muted small">${[
            ls.length ? `${ls.reduce((s, l) => s + l.sets.length, 0)} sets` : '',
            vol ? `${fmtNum(u.toW(vol))} ${u.w}` : '',
            cs.length ? `${cs.reduce((s, c) => s + c.min, 0)} min cardio` : '',
          ].filter(Boolean).join(' · ')}</span></summary>
        <ul>
          ${ls.map((l) => `<li><strong>${esc(l.name)}</strong> <span class="muted">${l.sets.map((s) => fmtSet(s, l.kind, u)).join(', ')}</span></li>`).join('')}
          ${cs.map((c) => `<li><strong>${CARDIO_BY_ID[c.type]?.name || 'Cardio'}</strong> <span class="muted">${c.min} min · ~${c.kcal} cal</span></li>`).join('')}
        </ul>
      </details>`;
    }).join('') : '<p class="muted">Your workouts will be listed here.</p>'}
    ${dates.size > 10 && !ui.histMore ? '<button class="btn btn-ghost btn-block" data-act="hist-more">Show more</button>' : ''}
  </section>`;
}

export function mount(ctx) {
  const el = document.getElementById('weight-chart');
  if (!el) return;
  const { state, ui, u } = ctx;
  const days = RANGES[ui.wRange] || 90;
  const all = weightSeries(state);
  const cutoff = addDays(dateKey(), -days);
  const s = all.filter((p) => p.date >= cutoff);
  renderWeightChart(el, s.length ? s : all.slice(-1), { conv: u.toW, unit: u.w, goalKg: state.profile.goalWeightKg });
}

export const actions = {
  'w-range'(ctx, el) { ctx.ui.wRange = el.dataset.v; ctx.render(); },
  'hist-more'(ctx) { ctx.ui.histMore = true; ctx.render(); },
};
