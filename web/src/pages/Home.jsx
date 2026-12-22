import { useState } from 'react';
import { useApi, useStore } from '../store.jsx';
import Streak from '../components/Streak.jsx';
import { Bolt, Check } from '../components/Icons.jsx';
import Mark from '../components/Mark.jsx';
import DaySheet from '../components/DaySheet.jsx';
import { t, tp } from '../i18n.js';
import { addDays, cap, DOW_SHORT, fmtDateLong, fmtKg, groupColor, parseDate, relDate, todayStr } from '../utils.js';

/** Dato del día (lo elige el servidor) */
function hintText(h) {
  switch (h.id) {
    case 'semana': return t('Un día más y cumples la semana.');
    case 'racha': return t('Llevas {n} semanas seguidas entrenando.', { n: h.n });
    case 'entrenos': return tp(h.n, 'Te falta 1 entreno para llegar a {total}.', 'Te faltan {n} entrenos para llegar a {total}.', { total: h.total });
    case 'grupo': return t('{n} días sin entrenar {name}.', { n: h.n, name: h.name });
    case 'progreso': return t('{name}: +{kg} kg desde que empezaste.', { name: h.name, kg: fmtKg(h.kg) });
    default: return tp(h.n, 'Llevas 1 entreno.', 'Llevas {n} entrenos.');
  }
}

function Ring({ value, max }) {
  const r = 42, c = 2 * Math.PI * r;
  const f = Math.min(1, max ? value / max : 0);
  return (
    <div className="ring">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" style={{ stroke: 'var(--surface-2)' }} />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round"
          style={{ stroke: 'var(--accent)', transition: 'stroke-dashoffset .6s' }} strokeDasharray={c} strokeDashoffset={c * (1 - f)} />
      </svg>
      <div className="lbl"><div><b>{value}<span style={{ display: 'inline', fontSize: 18, color: 'var(--text-3)' }}>/{max}</span></b><span>{t('días')}</span></div></div>
    </div>
  );
}

export default function Home() {
  const { user, groupById } = useStore();
  const today = todayStr();
  const { data: sum } = useApi(`/stats/summary?today=${today}`);
  const { data: recent } = useApi('/records/recent?limit=5');
  const [day, setDay] = useState(null);

  const d = parseDate(today);
  const weekDates = sum ? Array.from({ length: 7 }, (_, i) => addDays(sum.week.start, i)) : [];
  const trained = new Set(sum?.week.dates ?? []);
  const goal = sum?.weekly_goal ?? user.weekly_goal;
  const done = sum?.week.dates.length ?? 0;
  const left = Math.max(0, goal - done);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="kicker">{cap(fmtDateLong(today))}</div>
          <h1 className="title">{t('Hola, {name}', { name: user.display_name })}</h1>
        </div>
      </div>

      <div className="cols main-side">
        <div>
          <div className="card">
            <div className="week-card">
              {goal > 0 ? <Ring value={done} max={goal} /> : (
                <div className="ring"><div className="lbl"><div><b>{done}</b><span>{t(done === 1 ? 'día' : 'días')}</span></div></div></div>
              )}
              <div className="grow">
                <div className="h2">{t('Esta semana')}</div>
                <div className="small muted">
                  {goal > 0 ? (left > 0 ? tp(left, 'Te falta 1 día', 'Te faltan {n} días') : t('¡Objetivo cumplido!')) : t(done === 0 ? 'Aún no has ido' : '¡Sigue así!')}
                </div>
                <div className="week-dots">
                  {weekDates.map((wd, i) => (
                    <button key={wd} className={`${trained.has(wd) ? 'on' : ''} ${wd === today ? 'today' : ''}`} onClick={() => wd <= today && setDay(wd)} disabled={wd > today}>
                      <i>{trained.has(wd) ? <Check style={{ width: 14, height: 14 }} /> : parseDate(wd).getDate()}</i>{DOW_SHORT[i]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button className={`btn block lg mt ${sum?.trained_today ? '' : 'primary'}`} onClick={() => setDay(today)}>
            {sum?.trained_today ? <><Check style={{ color: 'var(--accent-text)' }} /> {t('Hoy ya has entrenado')}</> : <><Bolt /> {t('He ido al gym hoy')}</>}
          </button>

          <div className="stats-row mt">
            <div>{sum ? <Streak value={sum.streak} /> : <b>–</b>}<span>{t('semanas de racha')}</span></div>
            <div><b>{sum?.month_days ?? '–'}</b><span>{t('días este mes')}</span></div>
            <div><b>{sum?.month_prs ?? '–'}</b><span>{t('PRs este mes')}</span></div>
          </div>
          {sum?.hint && <a className="hint" href="#/logros">{hintText(sum.hint)}</a>}
        </div>

        <div className="section">
          <div className="between" style={{ margin: '0 2px 10px' }}>
            <div className="h2">{t('Últimas marcas')}</div>
            <a className="link" href="#/ejercicios">{t('Ver todo')}</a>
          </div>
          {recent && recent.records.length === 0 && (
            <div className="card empty">{t('Aún no hay marcas.')}<br />{t('Añade ejercicios o importa tu bloc desde')} <a className="link" href="#/perfil">{t('Ajustes')}</a>.</div>
          )}
          {recent && recent.records.length > 0 && (
            <div className="list">
              {recent.records.map((r) => {
                const g = groupById.get(r.group_id);
                return (
                  <a key={r.id} className="item" href={`#/ejercicios/${r.exercise_id}`}>
                    <span className="dot" style={{ background: groupColor(g) }} />
                    <div className="grow">
                      <div className="t ellipsis">{r.exercise_name}</div>
                      <div className="s">{cap(relDate(r.date, today))}</div>
                    </div>
                    {r.isPR && <span className="badge pr">PR</span>}
                    <Mark weight={r.weight} reps={r.reps} />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <DaySheet open={!!day} date={day} onClose={() => setDay(null)} />
    </div>
  );
}
