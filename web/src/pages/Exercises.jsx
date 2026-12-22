import { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { Plus, Search } from '../components/Icons.jsx';
import Mark from '../components/Mark.jsx';
import ExerciseSheet from '../components/ExerciseSheet.jsx';
import { t, tp } from '../i18n.js';
import Rich from '../components/Rich.jsx';
import { cap, equipmentLabel, groupColor, norm, relDate } from '../utils.js';

export default function Exercises() {
  const { exercises, groups } = useStore();
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState([]); // [] = Todos
  const [showArchived, setShowArchived] = useState(false);
  const [adding, setAdding] = useState(false);

  const active = exercises.filter((e) => !e.archived);
  const archivedCount = exercises.length - active.length;

  const sections = useMemo(() => {
    const list = exercises.filter((e) => (showArchived ? e.archived : !e.archived) && norm(e.name).includes(norm(q)));
    const secs = groups.map((g) => ({ group: g, items: list.filter((e) => e.group_id === g.id) }));
    secs.push({ group: null, items: list.filter((e) => !e.group_id || !groups.some((g) => g.id === e.group_id)) });
    return secs.filter((s) => s.items.length && (selected.length === 0 || selected.includes(s.group?.id ?? 'none')));
  }, [exercises, groups, q, selected, showArchived]);

  const usedGroups = groups.filter((g) => active.some((e) => e.group_id === g.id));
  const hasUngrouped = active.some((e) => !e.group_id || !groups.some((g) => g.id === e.group_id));
  const allKeys = [...usedGroups.map((g) => g.id), ...(hasUngrouped ? ['none'] : [])];
  // Selección múltiple: si se marcan todos los grupos, vuelve a "Todos"
  const toggleGroup = (id) => setSelected((cur) => {
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    return allKeys.every((k) => next.includes(k)) ? [] : next;
  });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <div className="kicker">{tp(active.length, '1 ejercicio', '{n} ejercicios')}</div>
          <h1 className="title">{t('Ejercicios')}</h1>
        </div>
        <div className="row">
          <a className="btn sm como" href="#/tecnica"><img className="tec" src="/assets/tecnica-1/curl-con-mancuernas-m.webp" alt="" width="28" height="28" />{t('Cómo se hace')}</a>
          <button className="btn primary desktop-only" onClick={() => setAdding(true)}><Plus /> {t('Nuevo ejercicio')}</button>
        </div>
      </div>

      <div className="cols main-side" style={{ marginBottom: 6 }}>
        <div className="search"><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Buscar ejercicio…')} type="search" /></div>
        <div />
      </div>
      {allKeys.length > 1 && (
        <div className="chips" style={{ marginTop: 10 }}>
          <button className={`chip ${selected.length === 0 ? 'active' : ''}`} onClick={() => setSelected([])}>{t('Todos')}</button>
          {usedGroups.map((g) => (
            <button key={g.id} className={`chip ${selected.includes(g.id) ? 'active' : ''}`} onClick={() => toggleGroup(g.id)} aria-pressed={selected.includes(g.id)}>
              <span className="dot" style={{ background: groupColor(g) }} />{g.name}
            </button>
          ))}
          {hasUngrouped && (
            <button className={`chip ${selected.includes('none') ? 'active' : ''}`} onClick={() => toggleGroup('none')} aria-pressed={selected.includes('none')}>
              <span className="dot" style={{ background: groupColor(null) }} />{t('Sin grupo')}
            </button>
          )}
        </div>
      )}

      {showArchived && <div className="badge grey mt">{t('Archivados')}</div>}

      {exercises.length === 0 && (
        <div className="card empty mt-lg">
          {t('Aún no tienes ejercicios.')}<br /><Rich s="Pulsa **+** para añadir uno o importa tu bloc desde" /> <a className="link" href="#/perfil">{t('Ajustes')}</a>.
        </div>
      )}
      {exercises.length > 0 && sections.length === 0 && <div className="empty">{t('Sin resultados.')}</div>}

      <div className="groups-grid" style={{ marginTop: 18 }}>
        {sections.map(({ group, items }) => (
          <section key={group?.id ?? 'none'}>
            <div className="section-label">
              <span className="dot" style={{ background: groupColor(group) }} />
              <span className="h2">{group?.name ?? t('Sin grupo')}</span>
              <span className="count">{items.length}</span>
            </div>
            <div className="list">
              {items.map((e) => (
                <a key={e.id} className="item" href={`#/ejercicios/${e.id}`}>
                  <div className="grow">
                    <div className="t ellipsis">{e.name}</div>
                    <div className="s">{[equipmentLabel(e.equipment), e.pr ? cap(relDate(e.pr.date)) : t('Sin marcas')].filter(Boolean).join(' · ')}</div>
                  </div>
                  {e.pr ? <Mark weight={e.pr.weight} reps={e.pr.reps} /> : <span className="dim">—</span>}
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>

      {archivedCount > 0 && (
        <div className="center mt-lg">
          <button className="link" style={{ color: 'var(--text-2)' }} onClick={() => setShowArchived((s) => !s)}>
            {showArchived ? t('← Volver a los activos') : t('Ver archivados ({n})', { n: archivedCount })}
          </button>
        </div>
      )}

      <button className="fab mobile-only" onClick={() => setAdding(true)} aria-label={t('Añadir ejercicio')}><Plus /></button>
      <ExerciseSheet open={adding} onClose={() => setAdding(false)} defaultGroupId={selected.length === 1 && selected[0] !== 'none' ? selected[0] : undefined}
        onCreated={(ex) => { location.hash = `#/ejercicios/${ex.id}`; }} />
    </div>
  );
}
