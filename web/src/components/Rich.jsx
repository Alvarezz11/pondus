import { Fragment } from 'react';
import { t } from '../i18n.js';

/**
 * Texto traducido con formato mínimo: **negrita** y {variables} (que pueden ser elementos).
 * <Rich s="Pulsa **Compartir** {icon}" icon={<ShareIcon />} />
 */
export default function Rich({ s, ...vars }) {
  const text = t(s);
  const parts = text.split(/(\*\*[^*]+\*\*|\{\w+\})/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith('**')) return <b key={i}>{fill(p.slice(2, -2), vars)}</b>;
    const m = p.match(/^\{(\w+)\}$/);
    if (m && vars[m[1]] !== undefined) return <Fragment key={i}>{vars[m[1]]}</Fragment>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
function fill(str, vars) {
  return str.replace(/\{(\w+)\}/g, (m, k) => (typeof vars[k] === 'string' || typeof vars[k] === 'number' ? vars[k] : m));
}
