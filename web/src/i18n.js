// Traducción sencilla: el texto en español es la clave y en inglés se busca en EN.
// t('Te faltan {n} días', { n: 2 }) → "2 days to go" en inglés.
import { EN } from './i18n-en.js';

const KEY = 'pondus:lang';
let lang = 'es';

export const LANGS = [
  { id: 'auto', label: 'Auto' },
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' },
];

export function resolveLang(pref) {
  if (pref === 'es' || pref === 'en') return pref;
  const nav = String((navigator.languages && navigator.languages[0]) || navigator.language || 'es').toLowerCase();
  return nav.startsWith('es') ? 'es' : 'en';
}

export function setLang(pref = 'auto') {
  lang = resolveLang(pref);
  document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, pref); } catch { /* sin almacenamiento */ }
  return lang;
}

export function loadCachedLang() {
  let pref = 'auto';
  try { pref = localStorage.getItem(KEY) || 'auto'; } catch { /* nada */ }
  return setLang(pref);
}

export const getLang = () => lang;
export const locale = () => (lang === 'en' ? 'en-GB' : 'es-ES');

export function t(text, vars) {
  let out = lang === 'en' && Object.prototype.hasOwnProperty.call(EN, text) ? EN[text] : text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  return out;
}

/** Elige singular/plural: tp(n, '1 día', '{n} días') */
export const tp = (n, one, many, vars = {}) => t(n === 1 ? one : many, { n, ...vars });

/** Array que devuelve la versión del idioma actual (para nombres de días y meses) */
export function localized(es, en) {
  return new Proxy([], { get: (_, k) => { const arr = lang === 'en' ? en : es; const v = arr[k]; return typeof v === 'function' ? v.bind(arr) : v; } });
}
