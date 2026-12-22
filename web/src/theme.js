// Temas (claro / oscuro / auto) y colores de acento.

export const ACCENTS = {
  lima:    { label: 'Lima',    color: '#c6ff3d', on: '#0b0b0c', lightText: '#4f7d00', img: 'none' },
  naranja: { label: 'Naranja', color: '#ff6b2c', on: '#160800', lightText: '#d9480f', img: 'hue-rotate(-62deg) saturate(1.35)' },
  azul:    { label: 'Azul',    color: '#3d8bff', on: '#ffffff', lightText: '#1f66e0', img: 'hue-rotate(135deg) saturate(1.4)' },
  rojo:    { label: 'Rojo',    color: '#ff3b4f', on: '#ffffff', lightText: '#dc1f35', img: 'hue-rotate(-85deg) saturate(1.6)' },
  violeta: { label: 'Violeta', color: '#9b6bff', on: '#ffffff', lightText: '#7342f0', img: 'hue-rotate(180deg) saturate(1.25)' },
};

export const THEMES = [
  { id: 'dark', label: 'Oscuro' },
  { id: 'light', label: 'Claro' },
  { id: 'auto', label: 'Auto' },
];

const KEY = 'pondus:appearance';
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

let current = { theme: 'dark', accent: 'lima' };

export function applyAppearance(theme = 'dark', accent = 'lima') {
  current = { theme, accent };
  const resolved = theme === 'auto' ? (mq?.matches ? 'light' : 'dark') : theme;
  const a = ACCENTS[accent] || ACCENTS.lima;
  const root = document.documentElement;
  root.dataset.theme = resolved;
  const text = resolved === 'light' ? a.lightText : a.color;
  root.style.setProperty('--accent', a.color);
  root.style.setProperty('--accent-rgb', hexToRgb(a.color));
  root.style.setProperty('--on-accent', a.on);
  root.style.setProperty('--accent-text', text);
  root.style.setProperty('--tec-filter', a.img); // las imágenes de técnica se dibujan en lima y se giran al acento
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'light' ? '#f4f4f6' : '#0b0b0c');
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* sin almacenamiento */ }
}

export function loadCachedAppearance() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* nada */ }
  applyAppearance(saved?.theme || 'dark', saved?.accent || 'lima');
}

mq?.addEventListener?.('change', () => { if (current.theme === 'auto') applyAppearance(current.theme, current.accent); });
