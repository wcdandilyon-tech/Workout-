// Lightweight SVG/HTML charts with hover + tap tooltips. No dependencies.
import { esc, fmtDate, parseKey, fmtNum } from './util.js';

// ---------- Shared tooltip ----------
let tipEl;
function tip() {
  if (!tipEl) {
    tipEl = document.createElement('div');
    tipEl.className = 'tip';
    tipEl.setAttribute('role', 'status');
    document.body.appendChild(tipEl);
  }
  return tipEl;
}

export function showTip(html, x, y) {
  const t = tip();
  t.innerHTML = html;
  t.classList.add('show');
  const r = t.getBoundingClientRect();
  const left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2));
  const top = y - r.height - 12 < 8 ? y + 16 : y - r.height - 12;
  t.style.left = `${left}px`;
  t.style.top = `${top}px`;
}

export function hideTip() {
  tipEl?.classList.remove('show');
}

/** Any element with data-tip="text" gets a tooltip on hover, focus and tap. */
export function initTips(root = document) {
  let timer;
  const open = (el, x, y) => {
    const text = el.getAttribute('data-tip');
    if (!text) return;
    const [val, ...rest] = text.split('|');
    showTip(`<strong>${esc(val)}</strong>${rest.length ? `<span>${esc(rest.join(' · '))}</span>` : ''}`, x, y);
  };
  root.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    open(el, r.left + r.width / 2, r.top);
    clearTimeout(timer);
    if (e.pointerType === 'touch') timer = setTimeout(hideTip, 2200);
  });
  root.addEventListener('pointerout', (e) => {
    if (e.target.closest?.('[data-tip]') && e.pointerType !== 'touch') hideTip();
  });
  root.addEventListener('focusin', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    open(el, r.left + r.width / 2, r.top);
  });
  root.addEventListener('focusout', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });
}

// ---------- Ring meter ----------
export function ring(value, goal, { size = 76, stroke = 8, cls = '' } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return `<svg class="ring ${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle class="ring-track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none"/>
    <circle class="ring-fill" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" fill="none"
      stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"
      transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

// ---------- Nice ticks ----------
function niceTicks(lo, hi, count = 4) {
  const span = hi - lo || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) || 10 * mag;
  const start = Math.floor(lo / step) * step;
  const ticks = [];
  for (let v = start; v <= hi + step * 0.001; v += step) ticks.push(Math.round(v * 1000) / 1000);
  if (ticks[ticks.length - 1] < hi) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

// ---------- Weight line chart ----------
/**
 * series: [{date, kg, avg}] ; conv: kg -> display unit ; unit: 'lb' | 'kg'
 */
export function renderWeightChart(el, series, { conv, unit, goalKg = null }) {
  if (!series.length) {
    el.innerHTML = '<p class="empty">Log your weight to see your trend here.</p>';
    return;
  }
  const W = Math.max(280, el.clientWidth || 340);
  const H = 210;
  const m = { l: 38, r: 52, t: 14, b: 26 };
  const pts = series.map((p) => ({ ...p, t: parseKey(p.date).getTime(), y: conv(p.kg), a: conv(p.avg) }));
  const goal = goalKg ? conv(goalKg) : null;
  let lo = Math.min(...pts.map((p) => Math.min(p.y, p.a)));
  let hi = Math.max(...pts.map((p) => Math.max(p.y, p.a)));
  const showGoal = goal != null && Math.abs(goal - pts[pts.length - 1].a) <= Math.max(8, (hi - lo) * 1.5);
  if (showGoal) { lo = Math.min(lo, goal); hi = Math.max(hi, goal); }
  const padY = Math.max(1, (hi - lo) * 0.12);
  const ticks = niceTicks(lo - padY, hi + padY, 4);
  const y0 = ticks[0];
  const y1 = ticks[ticks.length - 1];
  const t0 = pts[0].t;
  const t1 = pts.length > 1 ? pts[pts.length - 1].t : t0 + 86400000;
  const X = (t) => (pts.length === 1 ? (m.l + W - m.r) / 2 : m.l + ((t - t0) / (t1 - t0)) * (W - m.l - m.r));
  const Y = (v) => m.t + (1 - (v - y0) / (y1 - y0 || 1)) * (H - m.t - m.b);

  const grid = ticks.map((v) => `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/>
    <text class="tick" x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`).join('');

  const xLabels = (pts.length === 1 ? [pts[0]] : [pts[0], pts[pts.length - 1]])
    .map((p, i) => `<text class="tick" x="${X(p.t)}" y="${H - 6}" text-anchor="${pts.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}">${fmtDate(p.date)}</text>`).join('');

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.a).toFixed(1)}`).join('');
  const area = pts.length > 1 ? `${line}L${X(pts[pts.length - 1].t)},${H - m.b}L${X(t0)},${H - m.b}Z` : '';
  const dots = pts.map((p) => `<circle class="w-dot" cx="${X(p.t)}" cy="${Y(p.y)}" r="3.5"/>`).join('');
  const last = pts[pts.length - 1];
  const goalLine = showGoal
    ? `<line class="goal-line" x1="${m.l}" x2="${W - m.r}" y1="${Y(goal)}" y2="${Y(goal)}"/>
       <text class="tick goal-label" x="${W - m.r + 6}" y="${Y(goal) + 4}">Goal</text>`
    : '';

  el.innerHTML = `
    <svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img"
      aria-label="Weight trend, latest ${fmtNum(last.a, 1)} ${unit}">
      ${grid}
      <line class="axis" x1="${m.l}" x2="${W - m.r}" y1="${H - m.b}" y2="${H - m.b}"/>
      ${goalLine}
      ${area ? `<path class="w-area" d="${area}"/>` : ''}
      ${dots}
      <path class="w-line" d="${line}"/>
      <circle class="w-end" cx="${X(last.t)}" cy="${Y(last.a)}" r="5"/>
      <text class="end-label" x="${X(last.t) + 9}" y="${Y(last.a) + 4}">${fmtNum(last.a, 1)}</text>
      ${xLabels}
      <line class="crosshair" y1="${m.t}" y2="${H - m.b}" x1="-10" x2="-10"/>
      <circle class="hover-dot" r="5" cx="-10" cy="-10"/>
      <rect class="hit" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>
    </svg>`;

  const svg = el.querySelector('svg');
  const cross = svg.querySelector('.crosshair');
  const hdot = svg.querySelector('.hover-dot');
  const hit = svg.querySelector('.hit');
  const move = (e) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    let best = pts[0];
    for (const p of pts) if (Math.abs(X(p.t) - x) < Math.abs(X(best.t) - x)) best = p;
    const bx = X(best.t);
    cross.setAttribute('x1', bx); cross.setAttribute('x2', bx);
    hdot.setAttribute('cx', bx); hdot.setAttribute('cy', Y(best.a));
    svg.classList.add('hovering');
    showTip(`<strong>${fmtNum(best.y, 1)} ${unit}</strong><span>${fmtDate(best.date, { weekday: true })}</span>
      <span><i class="key key-line"></i>7-day trend ${fmtNum(best.a, 1)}</span>`,
      r.left + (bx / W) * r.width, r.top + (Y(best.a) / H) * r.height);
  };
  const leave = () => { svg.classList.remove('hovering'); hideTip(); };
  hit.addEventListener('pointermove', move);
  hit.addEventListener('pointerdown', move);
  hit.addEventListener('pointerleave', leave);
}

// ---------- Horizontal bars (sets per muscle) ----------
export function hBars(items, { max, target, unit = 'sets' }) {
  const top = Math.max(max || 0, target || 0, ...items.map((i) => i.value), 1);
  const tPos = target ? (target / top) * 100 : null;
  return `<div class="hbars" role="list">
    ${items.map((i) => `
      <div class="hbar" role="listitem" tabindex="0" data-tip="${fmtNum(i.value, 1)} ${unit}|${esc(i.label)}${i.note ? '|' + esc(i.note) : ''}">
        <span class="hbar-label">${esc(i.label)}</span>
        <span class="hbar-track">
          ${tPos != null ? `<span class="hbar-target" style="left:${tPos}%"></span>` : ''}
          <span class="hbar-fill lvl-${i.level ?? 2}" style="width:${i.value > 0 ? Math.max(2, (i.value / top) * 100) : 0}%"></span>
        </span>
        <span class="hbar-val">${i.value ? fmtNum(i.value, i.value % 1 ? 1 : 0) : '–'}</span>
      </div>`).join('')}
  </div>`;
}

// ---------- Columns (minutes per week) ----------
export function columns(items, { target, unit = 'min', height = 120 }) {
  const top = Math.max(target || 0, ...items.map((i) => i.value), 1);
  const lastIdx = items.length - 1;
  return `<div class="cols" style="height:${height + 22}px">
    ${target ? `<div class="cols-target" style="bottom:${22 + (target / top) * height}px"><span>${target} ${unit} goal</span></div>` : ''}
    ${items.map((i, idx) => `
      <div class="col" tabindex="0" data-tip="${fmtNum(i.value)} ${unit}|${esc(i.label)}">
        ${idx === lastIdx && i.value ? `<span class="col-val">${fmtNum(i.value)}</span>` : ''}
        <span class="col-fill" style="height:${i.value ? Math.max(3, (i.value / top) * height) : 0}px"></span>
        <span class="col-label">${esc(i.short)}</span>
      </div>`).join('')}
  </div>`;
}

// ---------- Activity heatmap ----------
export function heatmap(days) {
  // days: [{date, level 0-3, tip}] oldest -> newest, starting on a Monday
  return `<div class="heat" role="img" aria-label="Workout days over the last ${Math.round(days.length / 7)} weeks">
    ${days.map((d) => `<span class="heat-cell lvl-${d.level}${d.future ? ' future' : ''}" ${d.future ? '' : `tabindex="-1" data-tip="${esc(d.tip)}"`}></span>`).join('')}
  </div>`;
}
