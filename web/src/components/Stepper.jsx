import { useEffect, useState } from 'react';
import { Minus, Plus } from './Icons.jsx';
import { fmtNum, parseNum } from '../utils.js';
import { t } from '../i18n.js';

/** Selector numérico con botones +/−; admite coma decimal. */
export default function Stepper({ value, onChange, step = 1, min = 0, max = 9999, decimals = 0, unit, placeholder }) {
  const [text, setText] = useState(value === '' || value === null ? '' : fmtNum(value, decimals));
  useEffect(() => {
    const cur = parseNum(text);
    if (value === '' || value === null) { if (text !== '') setText(''); }
    else if (cur !== Number(value)) setText(fmtNum(value, decimals));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const clamp = (n) => Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  const bump = (d) => { const n = clamp(parseNum(text) + d); setText(fmtNum(n, decimals)); onChange(n); };

  return (
    <div className="stepper">
      <button type="button" onClick={() => bump(-step)} aria-label={t('Restar')}><Minus /></button>
      <input
        inputMode={decimals ? 'decimal' : 'numeric'}
        value={text}
        placeholder={placeholder}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,]/g, '');
          setText(t);
          onChange(t === '' ? '' : clamp(parseNum(t)));
        }}
      />
      {unit && <span className="unit">{unit}</span>}
      <button type="button" onClick={() => bump(step)} aria-label={t('Sumar')}><Plus /></button>
    </div>
  );
}
