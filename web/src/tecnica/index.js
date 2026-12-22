import { useEffect, useState } from 'react';
import { getLang } from '../i18n.js';
import { norm } from '../utils.js';

// El catálogo pesa: se descarga solo al abrirlo
const cache = {};
async function cargar(lang) {
  const [c, en] = await Promise.all([import('./catalogo.js'), lang === 'en' ? import('./catalogo-en.js') : null]);
  const tr = (tabla) => (s) => (en && en[tabla][s]) || s;
  const lista = c.MOVIMIENTOS.flatMap((m) => m.ejercicios.map((e) => ({ ...e, mov: m })));
  cache[lang] = {
    carpeta: c.CARPETA, movimientos: c.MOVIMIENTOS, lista, porId: new Map(lista.map((e) => [e.id, e])),
    tx: tr('TEXTOS'), tv: tr('VARIANTES'), tm: tr('MUSCULOS'),
  };
  return cache[lang];
}
export function useCatalogo(activo = true) {
  const lang = getLang();
  const [cat, setCat] = useState(cache[lang] || null);
  useEffect(() => {
    if (!activo || cat) return undefined;
    let vivo = true;
    cargar(lang).then((c) => vivo && setCat(c)).catch(() => {});
    return () => { vivo = false; };
  }, [activo, cat, lang]);
  return cat;
}

// ---------- parecido entre "mi ejercicio" y el catálogo ----------
const SINONIMOS = [
  [/pec\s?-?de(ck|c|k)s?\s+(invertid|invers|reverse)\w*/g, 'pajaros maquina'], [/(contractora|peck?|mariposa)\s+(invertid|invers)\w*/g, 'pajaros maquina'],
  [/pec\s?-?de(ck|c|k)s?|mariposa/g, 'contractora'], [/\b(uve|bilateral|bilat)\b/g, ''], [/\bunilateral\b/g, 'una mano'],
  [/\b(scott|preacher)\b/g, 'predicador'], [/\b(smith|guiada)\b/g, 'multipower'], [/\b(rdl)\b/g, 'peso muerto rumano'],
  [/\b(lumbares?|lumbar)\b/g, 'hiperextensiones'], [/\b(chin ?ups?)\b/g, 'dominadas supinas'], [/\b(pull ?ups?)\b/g, 'dominadas'], [/\b(push ?ups?)\b/g, 'flexiones'],
  [/\b(skull ?crushers?|rompecraneos)\b/g, 'press frances'], [/\b(reverse fly|deltoides? posterior|hombro posterior)\b/g, 'pajaros'], [/\b(bench press)\b/g, 'press banca'], [/\b(squats?)\b/g, 'sentadilla'], [/\b(dips)\b/g, 'fondos'],
  [/\bcalves?|pantorrillas?\b/g, 'gemelo'], [/\b(isquios?|isquiotibiales)\b/g, 'femoral'], [/\bjalones?\b/g, 'jalon'],
];
const VACIAS = new Set(['de', 'del', 'con', 'en', 'el', 'la', 'al', 'a', 'los', 'las', 'para', 'the', 'with', 'on']);
const palabras = (s) => norm(s).replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter((p) => p && !VACIAS.has(p)).map((p) => (p.length > 4 ? p.replace(/(es|s)$/, '') : p));
const igual = (a, b) => a === b || (a.length > 4 && b.length > 4 && a.slice(0, 5) === b.slice(0, 5));

/** Ejercicios del catálogo que más se parecen, del mejor al peor */
export function parecidos(cat, ex, grupo) {
  let nombre = norm(ex.name);
  if (/tras ?nuca/.test(nombre)) nombre = nombre.replace(/tras ?nuca/, /tric/.test(norm(grupo) + nombre) ? 'extension sobre cabeza' : 'press militar');
  for (const [re, por] of SINONIMOS) nombre = nombre.replace(re, por);
  const mias = [...new Set(palabras(nombre))];
  const g = palabras(grupo || '');
  return cat.lista.map((e, i) => {
    const textos = [...new Set([...palabras(e.nombre), ...palabras(e.mov.nombre), ...palabras(e.variante), ...palabras(cat.tx(e.nombre))])];
    const hay = mias.filter((p) => textos.some((q) => igual(p, q))).length;
    if (!hay) return { e, p: 0 };
    let p = (hay / mias.length) * 4 + (hay / Math.max(3, palabras(e.nombre).length)) * 1.5;
    if (g.length && (palabras(e.mov.grupo).some((q) => g.some((x) => igual(x, q))) || palabras(cat.tm(e.mov.grupo)).some((q) => g.some((x) => igual(x, q))) || palabras(e.principal.join(' ')).some((q) => g.some((x) => igual(x, q))))) p += 1.2;
    if (ex.equipment && ex.equipment === e.material) p += 1;
    return { e, p: p - i / 1e4 };
  }).filter((x) => x.p > 1.6).sort((a, b) => b.p - a.p).map((x) => x.e);
}
export const filtrar = (cat, lista, q) => {
  const ps = palabras(q);
  return ps.length ? lista.filter((e) => { const s = palabras(`${e.nombre} ${e.mov.nombre} ${e.variante} ${cat.tx(e.nombre)} ${cat.tx(e.mov.nombre)}`); return ps.every((p) => s.some((x) => x.startsWith(p) || igual(p, x))); }) : lista;
};
