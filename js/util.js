// Small, dependency-free helpers shared by every module. Pure functions only.

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const pad = (n) => String(n).padStart(2, '0');

/** Local calendar date key, e.g. "2026-12-02". */
export function dateKey(d = new Date()) {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function daysBetween(aKey, bKey) {
  return Math.round((parseKey(bKey) - parseKey(aKey)) / 86400000);
}

/** Monday-based start of week for a date key. */
export function weekStart(key) {
  const d = parseKey(key);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  d.setDate(d.getDate() - dow);
  return dateKey(d);
}

export function timeToMinutes(hhmm) {
  const [h, m] = (hhmm || '0:0').split(':').map(Number);
  return h * 60 + (m || 0);
}

export function minutesToTime(min) {
  return `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
}

export function fmtTime(hhmm) {
  const min = timeToMinutes(hhmm);
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${pad(m)} ${ap}` : `${h12} ${ap}`;
}

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function fmtDate(key, { weekday = false, year = false } = {}) {
  const d = parseKey(key);
  let s = `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  if (weekday) s = `${DAY_NAMES[d.getDay()]}, ${s}`;
  if (year) s += `, ${d.getFullYear()}`;
  return s;
}

export function relDay(key, today = dateKey()) {
  const diff = daysBetween(key, today);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7 && diff > 1) return `${diff} days ago`;
  return fmtDate(key, { year: parseKey(key).getFullYear() !== parseKey(today).getFullYear() });
}

export function relTime(ts, now = Date.now()) {
  const h = (now - ts) / 3600000;
  if (h < 1) return 'just now';
  if (h < 24) return `${Math.floor(h)}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

// ---------- Units (everything is stored metric) ----------
export const KG_PER_LB = 0.45359237;
export const ML_PER_OZ = 29.5735;
export const KM_PER_MI = 1.609344;

export const units = (u) => {
  const imp = u !== 'metric';
  return {
    imp,
    w: imp ? 'lb' : 'kg',
    v: imp ? 'oz' : 'ml',
    d: imp ? 'mi' : 'km',
    toW: (kg) => (imp ? kg / KG_PER_LB : kg),
    fromW: (x) => (imp ? x * KG_PER_LB : x),
    toV: (ml) => (imp ? ml / ML_PER_OZ : ml),
    fromV: (x) => (imp ? x * ML_PER_OZ : x),
    toD: (km) => (imp ? km / KM_PER_MI : km),
    fromD: (x) => (imp ? x * KM_PER_MI : x),
  };
};

export function round(n, dp = 0) {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

export function fmtNum(n, dp = 0) {
  if (n == null || Number.isNaN(n)) return '–';
  return round(n, dp).toLocaleString(undefined, { maximumFractionDigits: dp });
}

export function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

export function greeting(h = new Date().getHours()) {
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
