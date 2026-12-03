import { useApi, useStore } from '../store.jsx';
import Streak from '../components/Streak.jsx';
import { Heatmap, WeekBars } from '../components/Charts.jsx';
import { t } from '../i18n.js';
import { fmtKg, fmtNum, groupColor, todayStr } from '../utils.js';

const markText = (m) => (m.weight > 0 ? `${fmtKg(m.weight)}×${m.reps}` : `${m.reps} ${t('reps')}`);

export default function Stats() {
  const { groupById } = useStore();
  const { data: s } = useApi(`/stats?today=${todayStr()}`);

  if (!s) return <div className="page"><div className="spinner" /></div>;
  const maxG = Math.max(1, ...s.groups.map((g) => g.n));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="kicker">{t('{n} entrenos en total', { n: s.total_days })}</div>
          <h1 className="title">{t('Estadísticas')}</h1>
        </div>
      </div>

      <div className="stats-row">
        <div><Streak value={s.streak} /><span>{t('semanas de racha')}</span></div>
        <div><b>{s.best_streak}</b><span>{t('mejor racha')}</span></div>
        <div><b>{fmtNum(s.avg_per_week, 1)}</b><span>{t('días por semana')}</span></div>
      </div>

      <div className="cols two mt">
        <div className="card">
          <div className="between" style={{ marginBottom: 14 }}>
            <div className="h2">{t('Constancia')}</div>
            <span className="small dim">{t('{n} días en 6 meses', { n: s.days_6m })}</span>
          </div>
          <Heatmap start={s.heatmap.start} end={s.heatmap.end} dates={s.heatmap.dates} />
        </div>

        <div className="card">
          <div className="between" style={{ marginBottom: 10 }}>
            <div className="h2">{t('Días por semana')}</div>
            <span className="small dim">{t('últimas 12')}</span>
          </div>
          <WeekBars weeks={s.weeks} goal={s.weekly_goal} />
        </div>

        <div className="card">
          <div className="between">
            <div className="h2">{t('Grupos musculares')}</div>
            <span className="small dim">{t('90 días')}</span>
          </div>
          {s.groups.length === 0 ? <div className="small muted" style={{ paddingTop: 12 }}>{t('Marca qué entrenas cada día para ver el reparto.')}</div> : s.groups.slice(0, 6).map((row) => {
            const g = groupById.get(row.group_id);
            return (
              <div className="hbar" key={row.group_id}>
                <span className="ellipsis">{g?.name ?? '—'}</span>
                <span className="track"><i style={{ width: `${(row.n / maxG) * 100}%`, background: groupColor(g) }} /></span>
                <span className="n">{row.n}</span>
              </div>
            );
          })}
        </div>

        <div className="card">
          <div className="h2" style={{ marginBottom: 4 }}>{t('Más progreso')}</div>
          {s.progress.length === 0 ? <div className="small muted" style={{ paddingTop: 8 }}>{t('Cuando batas récords verás aquí qué ejercicios suben más.')}</div> : s.progress.slice(0, 4).map((p) => (
            <a key={p.exercise_id} className="between" href={`#/ejercicios/${p.exercise_id}`} style={{ padding: '10px 0', borderTop: '1px solid var(--border)' }}>
              <div className="grow">
                <div className="ellipsis" style={{ fontWeight: 600 }}>{p.name}</div>
                <div className="small muted">{markText(p.from)} → {markText(p.to)}</div>
              </div>
              <span className="num accent" style={{ fontWeight: 800, fontSize: 22 }}>+{fmtNum(p.pct, 0)}%</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
