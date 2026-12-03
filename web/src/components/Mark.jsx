import { fmtKg } from '../utils.js';
import { t } from '../i18n.js';

/** Muestra una marca: "70 kg × 8" o "12 reps" si es peso corporal. */
export default function Mark({ weight, reps, className = '', style }) {
  if (!(weight > 0)) {
    return <span className={`mark ${className}`} style={style}>{reps}<span className="u">{t('reps')}</span></span>;
  }
  return (
    <span className={`mark ${className}`} style={style}>
      {fmtKg(weight)}<span className="u">kg</span><span className="x">×</span>{reps}
    </span>
  );
}

export function GroupTag({ group, small = true }) {
  if (!group) return <span className={`chip ${small ? 'sm' : ''}`}><span className="dot" style={{ background: '#6b6b70' }} />{t('Sin grupo')}</span>;
  const color = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'][group.color_idx % 8];
  return <span className={`chip ${small ? 'sm' : ''}`}><span className="dot" style={{ background: color }} />{group.name}</span>;
}
