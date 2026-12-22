import { useMemo, useState } from 'react';
import { useApi, useStore } from '../store.jsx';
import { ChevronLeft, ChevronRight, Edit, Plus } from '../components/Icons.jsx';
import Mark from '../components/Mark.jsx';
import { LineChart } from '../components/Charts.jsx';
import TechniqueSheet from '../components/TechniqueSheet.jsx';
import RecordSheet from '../components/RecordSheet.jsx';
import ExerciseSheet from '../components/ExerciseSheet.jsx';
import { t, tp } from '../i18n.js';
import { cap, equipmentLabel, fmtDateShort, fmtKg, groupColor, relDate } from '../utils.js';

export default function ExerciseDetail({ id }) {
  const { groupById } = useStore();
  const { data, error, loading } = useApi(`/exercises/${id}`);
  const [metric, setMetric] = useState(null);
  const [recordSheet, setRecordSheet] = useState(null);
  const [editing, setEditing] = useState(false);
  const [tecnicaSheet, setTecnicaSheet] = useState(false);
  const verTecnica = (x) => { location.hash = `#/tecnica/${x}?ej=${id}`; };

  const ex = data?.exercise;
  const records = data?.records ?? [];
  const bodyweight = ex?.pr ? !(ex.pr.weight > 0) : false;
  const m = metric ?? (bodyweight ? 'reps' : 'weight');

  const points = useMemo(() => records.map((r) => ({
    date: r.date,
    value: m === 'weight' ? r.weight : m === 'e1rm' ? r.e1rm : r.reps,
    label: m === 'reps' ? `${r.reps} ${t('reps')}` : `${fmtKg(m === 'weight' ? r.weight : r.e1rm)} kg`,
  })), [records, m]);

  const back = () => (history.length > 1 ? history.back() : (location.hash = '#/ejercicios'));

  if (error) return <div className="page"><button className="icon-btn" onClick={back}><ChevronLeft /></button><div className="empty">{error.message}</div></div>;
  if (loading && !data) return <div className="page"><div className="spinner" /></div>;

  const g = groupById.get(ex.group_id);
  const first = data.first;

  return (
    <div className="page">
      <div className="page-head" style={{ alignItems: 'center' }}>
        <div className="row" style={{ gap: 14, minWidth: 0 }}>
          <button className="icon-btn" onClick={back} aria-label={t('Volver')}><ChevronLeft /></button>
          <div style={{ minWidth: 0 }}>
            <div className="kicker row" style={{ gap: 6, marginBottom: 2 }}><span className="dot" style={{ background: groupColor(g) }} />{g?.name ?? t('Sin grupo')}{ex.equipment ? ` · ${equipmentLabel(ex.equipment)}` : ''}{ex.archived ? ` · ${t('archivado')}` : ''}</div>
            <h1 className="title ellipsis">{ex.name}</h1>
          </div>
        </div>
        <button className="icon-btn" onClick={() => setEditing(true)} aria-label={t('Editar')}><Edit /></button>
      </div>

      <div className="cols main-side">
        <div>
          <div className="card">
            <div className="between small muted">
              <span>{t('Récord personal')}</span>
              {ex.pr && <span>{cap(relDate(ex.pr.date))}</span>}
            </div>
            {ex.pr ? (
              <>
                <div style={{ margin: '6px 0 2px' }}><Mark weight={ex.pr.weight} reps={ex.pr.reps} className="hero" /></div>
                <div className="small muted">
                  {ex.pr.weight > 0 && <>{t('1RM estimado')} <b style={{ color: 'var(--text)' }}>{fmtKg(ex.pr.e1rm)} kg</b></>}
                  {first && first.id !== ex.pr.id && <> · {t('empezaste en')} {first.weight > 0 ? `${fmtKg(first.weight)} × ${first.reps}` : `${first.reps} ${t('reps')}`}</>}
                </div>
              </>
            ) : <div className="muted" style={{ margin: '14px 0 4px' }}>{t('Todavía no hay marcas.')}</div>}
            <button className="btn primary block lg" style={{ marginTop: 18 }} onClick={() => setRecordSheet({})}><Plus /> {t('Nueva marca')}</button>
          </div>

          <button className="card como-fila" onClick={() => (ex.tecnica ? verTecnica(ex.tecnica) : setTecnicaSheet(true))}>
            <img className="tec" src={`/assets/tecnica-1/${ex.tecnica || 'curl-con-mancuernas'}-m.webp`} alt="" width="40" height="40" style={ex.tecnica ? undefined : { opacity: .45 }} />
            <span className="grow">{t('Cómo se hace')}</span><ChevronRight />
          </button>

          {records.length > 1 && (
            <div className="card">
              <div className="between" style={{ marginBottom: 14 }}>
                <div className="h2">{t('Progresión')}</div>
                <div className="seg">
                  {!bodyweight && <button className={m === 'weight' ? 'on' : ''} onClick={() => setMetric('weight')}>{t('Peso')}</button>}
                  {!bodyweight && <button className={m === 'e1rm' ? 'on' : ''} onClick={() => setMetric('e1rm')}>1RM</button>}
                  <button className={m === 'reps' ? 'on' : ''} onClick={() => setMetric('reps')}>{t('Reps')}</button>
                </div>
              </div>
              <LineChart points={points} />
            </div>
          )}
          {ex.notes && <div className="card"><div className="small muted" style={{ marginBottom: 4 }}>{t('Notas')}</div><div style={{ whiteSpace: 'pre-wrap' }}>{ex.notes}</div></div>}
        </div>

        {records.length > 0 && (
          <div className="section">
            <div className="between" style={{ margin: '0 2px 10px' }}>
              <div className="h2">{t('Historial')}</div><span className="small dim">{tp(records.length, '1 marca', '{n} marcas')}</span>
            </div>
            <div className="list">
              {[...records].reverse().map((r) => (
                <button key={r.id} className="item" onClick={() => setRecordSheet({ record: r })}>
                  <div className="grow">
                    <div className="t">{fmtDateShort(r.date, true)}</div>
                    {(r.note || r.source === 'session') && <div className="s ellipsis">{r.source === 'session' ? t('Desde sesión') : ''}{r.note && r.source === 'session' ? ' · ' : ''}{r.note}</div>}
                  </div>
                  {r.isPR && <span className="badge pr">PR</span>}
                  <Mark weight={r.weight} reps={r.reps} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <TechniqueSheet open={tecnicaSheet} onClose={() => setTecnicaSheet(false)} exercise={ex} onLinked={verTecnica} />
      <RecordSheet open={!!recordSheet} onClose={() => setRecordSheet(null)} exercise={ex} record={recordSheet?.record} />
      <ExerciseSheet open={editing} onClose={() => setEditing(false)} exercise={ex} onDeleted={() => { location.hash = '#/ejercicios'; }} />
    </div>
  );
}
