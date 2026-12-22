import { useEffect, useMemo, useState } from 'react';
import Sheet from './Sheet.jsx';
import Stepper from './Stepper.jsx';
import Mark from './Mark.jsx';
import { ChevronLeft, Clock, Dumbbell, Fire, Note, Plus, Repeat, Search, Trash, X } from './Icons.jsx';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { cap, compareMarks, equipmentLabel, fmtDateLong, fmtDateShort, fmtKg, groupColor, norm, parseNum, todayStr } from '../utils.js';
import { t } from '../i18n.js';

/** Cabecera de un bloque opcional con botón para quitarlo */
function OptionalHead({ icon: Icon, title, onRemove }) {
  return (
    <div className="between" style={{ marginBottom: 8 }}>
      <span className="label" style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}><Icon style={{ width: 15, height: 15 }} />{t(title)}</span>
      <button type="button" className="row small muted" style={{ gap: 4 }} onClick={onRemove}><X style={{ width: 14, height: 14 }} />{t('Quitar')}</button>
    </div>
  );
}

/** Registro de un día: asistencia y grupos; duración, nota y sesión completa son opcionales. */
export default function DaySheet({ open, onClose, date }) {
  const { groups, exercises, exerciseById, groupById, refresh, toast } = useStore();
  const [loading, setLoading] = useState(true);
  const [existing, setExisting] = useState(null);
  const [attended, setAttended] = useState(true);
  const [groupIds, setGroupIds] = useState([]);
  const [duration, setDuration] = useState(null);   // null = no añadida
  const [notes, setNotes] = useState(null);         // null = no añadida
  const [blocks, setBlocks] = useState(null);       // null = sin sesión; [] = sesión vacía
  const [sessionTouched, setSessionTouched] = useState(false);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);         // último entreno de esos grupos, para repetirlo
  const future = date > todayStr();

  useEffect(() => {
    if (!open || !date) return;
    setLoading(true); setPicking(false); setSessionTouched(false);
    api.get(`/workouts/${date}`).then(({ workout }) => {
      setExisting(workout);
      setAttended(true);
      setGroupIds(workout?.group_ids ?? []);
      setDuration(workout?.duration_min ?? null);
      setNotes(workout?.notes ? workout.notes : null);
      if (workout?.sets?.length) {
        const map = new Map();
        for (const s of workout.sets) {
          if (!map.has(s.exercise_id)) map.set(s.exercise_id, { exercise_id: s.exercise_id, sets: [] });
          map.get(s.exercise_id).sets.push({ weight: s.weight > 0 ? fmtKg(s.weight) : '', reps: s.reps ? String(s.reps) : '' });
        }
        setBlocks([...map.values()]);
      } else setBlocks(null);
    }).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, [open, date, toast]);

  // "Repetir última sesión": con la sesión vacía, busca el último entreno con series de los grupos marcados
  const sessionEmpty = attended && Array.isArray(blocks) && blocks.length === 0;
  const groupKey = [...groupIds].sort((a, b) => a - b).join(',');
  useEffect(() => {
    if (!open || !sessionEmpty || !groupKey) { setLast(null); return undefined; }
    let alive = true;
    api.get(`/workouts/last?groups=${groupKey}&before=${date}`)
      .then(({ workout }) => { if (alive) setLast(workout); })
      .catch(() => { if (alive) setLast(null); });
    return () => { alive = false; };
  }, [open, sessionEmpty, groupKey, date]);

  // Sus ejercicios de los grupos marcados; los valores de entonces van como placeholder (hw/hr), no como dato
  const lastBlocks = useMemo(() => {
    if (!last) return [];
    const map = new Map();
    for (const s of last.sets) {
      const ex = exerciseById.get(s.exercise_id);
      if (!ex || ex.archived || (ex.group_id && !groupIds.includes(ex.group_id))) continue;
      if (!map.has(ex.id)) map.set(ex.id, { exercise_id: ex.id, sets: [] });
      map.get(ex.id).sets.push({ weight: '', reps: '', hw: s.weight > 0 ? fmtKg(s.weight) : '0', hr: String(s.reps || 0) });
    }
    return [...map.values()];
  }, [last, exerciseById, groupIds]);
  const lastLabel = groups.filter((g) => groupIds.includes(g.id) && last?.group_ids.includes(g.id)).map((g) => g.name).join(' + ');
  const repeatLast = () => { touch(); setBlocks(lastBlocks); };

  const toggleGroup = (id) => setGroupIds((g) => (g.includes(id) ? g.filter((x) => x !== id) : [...g, id]));
  const touch = () => setSessionTouched(true);

  function addExercise(ex) {
    touch();
    setBlocks((b) => ((b ?? []).some((x) => x.exercise_id === ex.id) ? b : [...(b ?? []), { exercise_id: ex.id, sets: [{ weight: '', reps: '' }] }]));
    if (ex.group_id && !groupIds.includes(ex.group_id)) setGroupIds((g) => [...g, ex.group_id]);
    setPicking(false);
  }
  const updateSet = (bi, si, key, val) => {
    touch();
    setBlocks((b) => b.map((blk, i) => (i !== bi ? blk : { ...blk, sets: blk.sets.map((s, j) => (j === si ? { ...s, [key]: val.replace(/[^\d.,]/g, '') } : s)) })));
  };
  const addSet = (bi) => {
    touch();
    setBlocks((b) => b.map((blk, i) => (i !== bi ? blk : { ...blk, sets: [...blk.sets, { ...(blk.sets[blk.sets.length - 1] || { weight: '', reps: '' }) }] })));
  };
  const removeSet = (bi, si) => {
    touch();
    setBlocks((b) => b.map((blk, i) => (i !== bi ? blk : { ...blk, sets: blk.sets.filter((_, j) => j !== si) })).filter((blk) => blk.sets.length));
  };
  const removeBlock = (bi) => { touch(); setBlocks((b) => b.filter((_, i) => i !== bi)); };
  const removeSession = () => {
    if ((blocks ?? []).some((b) => b.sets.some((s) => s.weight || s.reps)) && !confirm(t('¿Quitar la sesión completa? Se borrarán las series de este día.'))) return;
    touch(); setBlocks(null);
  };

  async function save() {
    setBusy(true);
    try {
      if (!attended) {
        if (existing) {
          if (!confirm(t('¿Quitar este día del calendario?'))) { setBusy(false); return; }
          await api.del(`/workouts/${date}`);
          toast(t('Día quitado'));
        }
      } else {
        const body = { notes: notes ?? '', duration_min: duration === null || duration === '' ? null : Number(duration), group_ids: groupIds };
        if (sessionTouched) {
          body.sets = (blocks ?? []).flatMap((b) => b.sets.map((s) => ({ exercise_id: b.exercise_id, weight: parseNum(s.weight), reps: Math.round(parseNum(s.reps)) })))
            .filter((s) => s.weight > 0 || s.reps > 0);
        }
        const res = await api.put(`/workouts/${date}`, body);
        if (res.newPRs?.length) {
          for (const p of res.newPRs) {
            const val = p.weight > 0 ? `${fmtKg(p.weight)} kg × ${p.reps}` : `${p.reps} ${t('reps')}`;
            toast(`${t('¡Nuevo PR!')} ${p.exercise_name} · ${val}`, 'pr', 4200);
          }
        } else toast(existing ? t('Guardado') : `💪 ${t('¡Día apuntado!')}`);
      }
      await refresh();
      onClose();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  const title = date ? cap(fmtDateLong(date)) : '';

  if (picking) {
    return (
      <Sheet open={open} onClose={() => setPicking(false)} title={t('Elegir ejercicio')} eyebrow={title}
        headRight={<button className="icon-btn plain" onClick={() => setPicking(false)} aria-label={t('Volver')}><ChevronLeft /></button>}>
        <ExercisePicker exercises={exercises} groupById={groupById} exclude={(blocks ?? []).map((b) => b.exercise_id)} onPick={addExercise} />
      </Sheet>
    );
  }

  const optionals = [
    duration === null && { key: 'dur', icon: Clock, label: 'Duración', on: () => setDuration('') },
    notes === null && { key: 'note', icon: Note, label: 'Nota', on: () => setNotes('') },
    blocks === null && { key: 'ses', icon: Dumbbell, label: 'Sesión completa', on: () => { touch(); setBlocks([]); } },
  ].filter(Boolean);

  return (
    <Sheet open={open} onClose={onClose} eyebrow={t(date === todayStr() ? 'Hoy' : 'Registro del día')} title={title}
      footer={!future && !loading && (
        <button className={`btn block lg ${attended ? 'primary' : 'danger'}`} onClick={save} disabled={busy}>
          {t(!attended ? (existing ? 'Quitar del calendario' : 'Cerrar') : 'Guardar')}
        </button>
      )}>
      {loading ? <div className="spinner" /> : future ? (
        <div className="empty">{t('Este día todavía no ha llegado.')}</div>
      ) : (
        <>
          <button className="card between" style={{ width: '100%', marginBottom: 18, textAlign: 'left', padding: '14px 16px' }} onClick={() => setAttended((a) => !a)}>
            <span style={{ fontWeight: 600 }}>{t('Fui al gym')}</span>
            <span className={`switch ${attended ? 'on' : ''}`} />
          </button>

          {attended && (
            <>
              <div className="field">
                <label>{t('¿Qué entrenaste?')}</label>
                <div className="chips wrap">
                  {groups.map((g) => {
                    const on = groupIds.includes(g.id);
                    return (
                      <button key={g.id} type="button" className="chip" onClick={() => toggleGroup(g.id)}
                        style={on ? { background: groupColor(g) + '2e', borderColor: groupColor(g), fontWeight: 600 } : undefined}>
                        <span className="dot" style={{ background: groupColor(g) }} />{g.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {duration !== null && (
                <div className="field">
                  <OptionalHead icon={Clock} title="Duración" onRemove={() => setDuration(null)} />
                  <Stepper value={duration} onChange={setDuration} step={15} max={600} unit="min" placeholder="0" />
                </div>
              )}

              {notes !== null && (
                <div className="field">
                  <OptionalHead icon={Note} title="Nota" onRemove={() => setNotes(null)} />
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('¿Cómo fue?')} maxLength={1000} style={{ minHeight: 60 }} autoFocus />
                </div>
              )}

              {blocks !== null && (
                <div className="field">
                  <OptionalHead icon={Dumbbell} title="Sesión completa" onRemove={removeSession} />
                  {blocks.length === 0 && lastBlocks.length > 0 && (
                    <button className="btn block" style={{ marginBottom: 10 }} onClick={repeatLast}>
                      <Repeat /> <span className="ellipsis">{t('Repetir última sesión de {g}', { g: lastLabel })}</span>
                      <span className="dim" style={{ fontWeight: 400 }}>· {fmtDateShort(last.date)}</span>
                    </button>
                  )}
                  {blocks.map((b, bi) => {
                    const ex = exerciseById.get(b.exercise_id);
                    const g = groupById.get(ex?.group_id);
                    return (
                      <div className="ex-block" key={b.exercise_id}>
                        <div className="between">
                          <div className="row grow" style={{ gap: 8 }}>
                            <span className="dot" style={{ background: groupColor(g) }} />
                            <div className="grow">
                              <div style={{ fontWeight: 600 }} className="ellipsis">{ex?.name ?? t('Ejercicio')}</div>
                              {ex?.pr && <div className="small dim">PR {ex.pr.weight > 0 ? `${fmtKg(ex.pr.weight)} kg × ${ex.pr.reps}` : `${ex.pr.reps} ${t('reps')}`}</div>}
                            </div>
                          </div>
                          <button className="btn sm ghost" style={{ color: 'var(--danger)' }} onClick={() => removeBlock(bi)}><Trash style={{ width: 16, height: 16 }} /></button>
                        </div>
                        <div className="set-head"><span>#</span><span>kg</span><span>{t('reps')}</span><span /></div>
                        {b.sets.map((s, si) => {
                          const w = parseNum(s.weight), r = parseNum(s.reps);
                          const isPR = !!ex?.pr && (w > 0 || r > 0) && compareMarks({ weight: w, reps: r }, ex?.pr) > 0;
                          return (
                            <div className={`set-row ${isPR ? 'pr' : ''}`} key={si}>
                              <span className="i">{isPR ? <Fire style={{ width: 17, height: 17, verticalAlign: -3 }} /> : si + 1}</span>
                              <input inputMode="decimal" value={s.weight} placeholder={s.hw ?? (ex?.pr?.weight > 0 ? fmtKg(ex.pr.weight) : '0')} onChange={(e) => updateSet(bi, si, 'weight', e.target.value)} aria-label={t('Peso')} />
                              <input inputMode="numeric" value={s.reps} placeholder={s.hr ?? (ex?.pr ? String(ex.pr.reps) : '0')} onChange={(e) => updateSet(bi, si, 'reps', e.target.value)} aria-label={t('Repeticiones')} />
                              <button className="del" onClick={() => removeSet(bi, si)} aria-label={t('Quitar serie')}><X /></button>
                            </div>
                          );
                        })}
                        <button className="link" style={{ marginTop: 8 }} onClick={() => addSet(bi)}>+ {t('Serie')}</button>
                      </div>
                    );
                  })}
                  <button className="btn block" onClick={() => setPicking(true)}><Plus /> {t('Añadir ejercicio')}</button>
                </div>
              )}

              {optionals.length > 0 && (
                <div className="chips wrap" style={{ marginTop: 4 }}>
                  {optionals.map((o) => {
                    const Icon = o.icon;
                    return <button key={o.key} type="button" className="chip" style={{ borderStyle: 'dashed', borderColor: 'var(--surface-3)' }} onClick={o.on}><Plus style={{ width: 14, height: 14 }} />{t(o.label)}</button>;
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </Sheet>
  );
}

function ExercisePicker({ exercises, groupById, exclude, onPick }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => exercises
    .filter((e) => !e.archived && !exclude.includes(e.id) && norm(e.name).includes(norm(q)))
    .sort((a, b) => (groupById.get(a.group_id)?.sort ?? 99) - (groupById.get(b.group_id)?.sort ?? 99) || a.name.localeCompare(b.name)),
  [exercises, exclude, q, groupById]);
  return (
    <>
      <div className="search" style={{ marginBottom: 8 }}><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Buscar ejercicio…')} /></div>
      {list.length === 0 && <div className="empty">{t('No hay ejercicios. Créalos primero en Ejercicios.')}</div>}
      {list.map((e) => {
        const g = groupById.get(e.group_id);
        return (
          <button key={e.id} className="picker-item" onClick={() => onPick(e)}>
            <span className="dot" style={{ background: groupColor(g) }} />
            <div className="grow">
              <div style={{ fontWeight: 600 }}>{e.name}</div>
              <div className="small dim">{[g?.name ?? t('Sin grupo'), equipmentLabel(e.equipment)].filter(Boolean).join(' · ')}</div>
            </div>
            {e.pr && <Mark weight={e.pr.weight} reps={e.pr.reps} style={{ fontSize: 18 }} />}
          </button>
        );
      })}
    </>
  );
}
