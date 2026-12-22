import { Fire } from './Icons.jsx';
import { t } from '../i18n.js';

/** Número de racha con el fuego de fondo, en el color de acento; sin racha, solo el 0. */
export default function Streak({ value }) {
  if (!value) return <b>0</b>;
  return (
    <b className="streak" aria-label={t('{n} semanas de racha', { n: value })}>
      <Fire className="flame" />
      <span className="n">{value}</span>
    </b>
  );
}
