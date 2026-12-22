import { t } from './i18n.js';

// Textos de cada familia de logros (los niveles y valores los calcula el servidor)
export const TEXTOS = {
  racha: { titulo: 'Constancia', dato: (n) => t('{n} semanas seguidas', { n }) },
  entrenos: { titulo: 'Entrenos', dato: (n) => t('{n} entrenos', { n }) },
  records: { titulo: 'Récords batidos', dato: (n) => t('{n} récords', { n }) },
  fuerza: { titulo: 'Fuerza', dato: (n) => t('{n} kg en un ejercicio', { n }) },
  mes: { titulo: 'Mejor mes', dato: (n) => t('{n} días en un mes', { n }) },
};
export const nombreLogro = (id, nivel) => (nivel.nombre ? t(nivel.nombre) : TEXTOS[id].dato(nivel.n));
