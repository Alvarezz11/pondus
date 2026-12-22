import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import Stepper from './Stepper.jsx';
import Mark from './Mark.jsx';
import { Fire, Trash } from './Icons.jsx';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { compareMarks, e1rm, fmtKg, todayStr } from '../utils.js';
import { t } from '../i18n.js';

/**
 * Hoja para apuntar una marca nueva o editar una existente.
 * exercise: resumen del ejercicio (con pr). record: si se edita.
 */
export default function RecordSheet({ open, onClose, exercise, record }) {
  const { refresh, toast, askGym } = useStore();
  const editing = !!record;
  const pr = exercise?.pr;
  const bodyweight = pr ? !(pr.weight > 0) : false;
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(0);
  const [date, setDate] = useState(todayStr());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (record) { setWeight(record.weight); setReps(record.reps); setDate(record.date); setNote(record.note || ''); }
    else { setWeight(pr?.weight ?? 0); setReps(pr?.reps ?? 8); setDate(todayStr()); setNote(''); }
  }, [open, record, pr]);

  const w = Number(weight) || 0, r = Number(reps) || 0;
  const beats = !editing && !!pr && (w > 0 || r > 0) && compareMarks({ weight: w, reps: r }, pr) > 0;

  async function save() {
    if (w <= 0 && r <= 0) return toast(t('Indica peso o repeticiones'), 'error');
    setBusy(true);
    try {
      if (editing) {
        await api.patch(`/records/${record.id}`, { weight: w, reps: r, date, note });
        toast(t('Marca actualizada'));
      } else {
        const res = await api.post('/records', { exercise_id: exercise.id, weight: w, reps: r, date, note });
        toast(t(res.isPR ? '¡Nuevo PR!' : 'Marca guardada'), res.isPR ? 'pr' : 'info', res.isPR ? 3200 : 2200);
        await refresh();
        onClose();
        if (res.isPR && date === todayStr()) askGym(exercise);
        return;
      }
      await refresh();
      onClose();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm(t('¿Borrar esta marca del historial?'))) return;
    setBusy(true);
    try { await api.del(`/records/${record.id}`); toast(t('Marca borrada')); await refresh(); onClose(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} onClose={onClose} eyebrow={exercise?.name} title={t(editing ? 'Editar marca' : 'Nueva marca')}
      footer={<>
        {editing && <button className="btn danger" onClick={remove} disabled={busy} aria-label={t('Borrar')}><Trash /></button>}
        <button className="btn primary block lg" onClick={save} disabled={busy}>{editing ? t('Guardar cambios') : beats ? <><Fire plain /> {t('Guardar nuevo PR')}</> : t('Guardar marca')}</button>
      </>}>
      {pr && !editing && (
        <div className="card between" style={{ marginBottom: 16, padding: '12px 14px' }}>
          <span className="muted small">{t('Tu PR actual')}</span>
          <Mark weight={pr.weight} reps={pr.reps} style={{ fontSize: 22 }} />
        </div>
      )}
      <div className="grid2" style={{ gap: 12 }}>
        <div className="field">
          <label>{t('Peso (kg)')}</label>
          <Stepper value={weight} onChange={setWeight} step={2.5} decimals={2} max={1000} />
        </div>
        <div className="field">
          <label>{t('Repeticiones')}</label>
          <Stepper value={reps} onChange={setReps} step={1} max={500} />
        </div>
      </div>
      <div className="small muted" style={{ marginTop: -6, marginBottom: 16, minHeight: 18 }}>
        {w > 0 ? <>{t('1RM estimado')}: <b style={{ color: 'var(--text)' }}>{fmtKg(e1rm(w, r))} kg</b></> : bodyweight || w === 0 ? t('Peso 0 = peso corporal (cuentan las repeticiones)') : null}
        {beats && <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}> · {t('supera tu PR')}</span>}
      </div>
      <div className="field">
        <label>{t('Fecha')}</label>
        <input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value || todayStr())} />
      </div>
      <div className="field">
        <label>{t('Nota (opcional)')}</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('Ej. con agarre cerrado')} maxLength={300} />
      </div>
    </Sheet>
  );
}
