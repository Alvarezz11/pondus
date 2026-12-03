import { t, localized, locale, getLang } from './i18n.js';

export const GROUP_COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
export const groupColor = (g) => (g ? GROUP_COLORS[((g.color_idx ?? 0) % 8 + 8) % 8] : '#6b6b70');

export const DOW_SHORT = localized(['L', 'M', 'X', 'J', 'V', 'S', 'D'], ['M', 'T', 'W', 'T', 'F', 'S', 'S']);
export const DOW_LONG = localized(['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
export const MONTHS = localized(['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
export const MONTHS_SHORT = localized(['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']);

const pad = (n) => String(n).padStart(2, '0');
export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => toDateStr(new Date());
export const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return toDateStr(d); };
export const dow = (s) => (parseDate(s).getDay() + 6) % 7; // 0 = lunes
export const weekStart = (s) => addDays(s, -dow(s));
export const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);

/** Matriz del mes (semanas que empiezan en lunes) */
export function monthGrid(year, month) {
  const first = toDateStr(new Date(year, month, 1, 12));
  const start = weekStart(first);
  const lastDay = new Date(year, month + 1, 0, 12).getDate();
  const last = toDateStr(new Date(year, month, lastDay, 12));
  const weeks = [];
  let cur = start;
  while (cur <= last || weeks.length === 0) {
    const w = [];
    for (let i = 0; i < 7; i++) { w.push(cur); cur = addDays(cur, 1); }
    weeks.push(w);
  }
  return weeks;
}

export function fmtNum(n, max = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return '–';
  return Number(n).toLocaleString(locale(), { maximumFractionDigits: max, useGrouping: false });
}
export const fmtKg = (w) => fmtNum(w, 2);
export const parseNum = (v) => { const n = Number(String(v ?? '').replace(',', '.').trim()); return Number.isFinite(n) ? n : 0; };

export function fmtDateLong(s) {
  const d = parseDate(s);
  if (getLang() === 'en') return `${DOW_LONG[dow(s)]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `${DOW_LONG[dow(s)]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}
export function fmtDateShort(s, withYear = false) {
  const d = parseDate(s);
  const base = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
  return withYear ? `${base} ${d.getFullYear()}` : base;
}

export function relDate(s, today = todayStr()) {
  if (!s) return '';
  const n = daysBetween(s, today);
  if (n <= 0) return n === 0 ? t('hoy') : fmtDateShort(s);
  if (n === 1) return t('ayer');
  if (n < 7) return t('hace {n} días', { n });
  if (n < 30) { const w = Math.round(n / 7); return w <= 1 ? t('hace 1 sem') : t('hace {n} sem', { n: w }); }
  if (n < 365) { const m = Math.round(n / 30.4); return m <= 1 ? t('hace 1 mes') : t('hace {n} meses', { n: m }); }
  const y = Math.floor(n / 365); return y === 1 ? t('hace 1 año') : t('hace {n} años', { n: y });
}

export function e1rm(weight, reps) {
  const w = Number(weight) || 0, r = Number(reps) || 0;
  if (w <= 0) return 0;
  if (r <= 1) return w;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}
export function compareMarks(a, b) {
  if (!b) return 1;
  if (!a) return -1;
  const dw = Number(a.weight) - Number(b.weight);
  if (Math.abs(dw) > 1e-9) return dw;
  return Number(a.reps) - Number(b.reps);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h >= 6 && h < 14) return t('Buenos días');
  if (h >= 14 && h < 21) return t('Buenas tardes');
  return t('Buenas noches');
}

export const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const eq = (id, es) => ({ id, get label() { return t(es); } });
export const EQUIPMENT = [
  eq('barra', 'Barra'), eq('mancuernas', 'Mancuernas'), eq('polea', 'Polea'),
  eq('maquina', 'Máquina'), eq('corporal', 'Peso corporal'), eq('otro', 'Otro'),
];
export const equipmentLabel = (id) => EQUIPMENT.find((e) => e.id === id)?.label ?? '';
