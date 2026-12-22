import { ChevronLeft } from '../components/Icons.jsx';
import { useApi } from '../store.jsx';
import { TEXTOS, nombreLogro } from '../logros.js';
import { t } from '../i18n.js';
import { fmtKg, todayStr } from '../utils.js';

function Hex({ n, on }) {
  const s = String(n);
  return (
    <svg className={`hex ${on ? 'on' : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 6 88 28v44L50 94 12 72V28Z" />
      <text x="50" y={s.length > 3 ? 61 : 64} fontSize={s.length > 3 ? 32 : 40}>{s}</text>
    </svg>
  );
}

export default function Logros() {
  const { data } = useApi(`/logros?today=${todayStr()}`);
  if (!data) return <div className="page"><div className="spinner" /></div>;
  const total = data.logros.reduce((a, l) => a + l.niveles.length, 0);
  const hechos = data.logros.reduce((a, l) => a + l.nivel, 0);
  return (
    <div className="page">
      <div className="page-head" style={{ alignItems: 'center', justifyContent: 'flex-start', gap: 14 }}>
        <a className="icon-btn" href="#/" aria-label={t('Volver')}><ChevronLeft /></a>
        <div><div className="kicker" style={{ marginBottom: 2 }}>{t('{n} de {total} conseguidos', { n: hechos, total })}</div><h1 className="title">{t('Logros')}</h1></div>
      </div>
      {data.logros.map((l) => {
        const tx = TEXTOS[l.id];
        const actual = l.niveles[l.nivel - 1];
        const base = actual?.n ?? 0;
        const pct = l.siguiente ? Math.max(0, Math.min(100, ((l.valor - base) / (l.siguiente - base)) * 100)) : 100;
        return (
          <div className="card" key={l.id}>
            <div className="logro">
              <Hex n={actual?.n ?? l.siguiente} on={!!actual} />
              <div className="grow">
                <div className="between"><div className="h2 ellipsis">{actual?.nombre ? t(actual.nombre) : t(tx.titulo)}</div><span className="num" style={{ fontWeight: 700, fontSize: 18 }}>{fmtKg(l.valor)}</span></div>
                <div className="barra"><i style={{ width: `${pct}%` }} /></div>
                <div className="small muted">{l.siguiente ? t('Siguiente: {x}', { x: tx.dato(l.siguiente) }) : t('Nivel máximo')}</div>
              </div>
            </div>
            <div className="niveles">
              {l.niveles.map((n, i) => <span key={n.n} className={i < l.nivel ? 'on' : ''}>{n.nombre ? `${t(n.nombre)} · ${n.n}` : n.n}</span>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
