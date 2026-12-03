import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import Stepper from './Stepper.jsx';
import { Archive, Trash } from './Icons.jsx';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { EQUIPMENT, groupColor } from '../utils.js';
import { t } from '../i18n.js';

/** Crear o editar un ejercicio. */
export default function ExerciseSheet({ open, onClose, exercise, defaultGroupId, onCreated, onDeleted }) {
  const { groups, refresh, toast } = useStore();
  const editing = !!exercise;
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState(null);
  const [notes, setNotes] = useState('');
  const [equipment, setEquipment] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(exercise?.name ?? '');
    setGroupId(exercise ? exercise.group_id : defaultGroupId ?? groups[0]?.id ?? null);
    setNotes(exercise?.notes ?? '');
    setEquipment(exercise?.equipment ?? '');
    setWeight(''); setReps('');
  }, [open, exercise, defaultGroupId, groups]);

  async function save() {
    if (!name.trim()) return toast(t('Pon un nombre'), 'error');
    setBusy(true);
    try {
      if (editing) {
        await api.patch(`/exercises/${exercise.id}`, { name, group_id: groupId, notes, equipment });
        toast(t('Ejercicio actualizado'));
      } else {
        const body = { name, group_id: groupId, notes, equipment };
        if (Number(weight) > 0 || Number(reps) > 0) Object.assign(body, { weight: Number(weight) || 0, reps: Number(reps) || 0 });
        const res = await api.post('/exercises', body);
        toast(t('Ejercicio añadido'));
        onCreated?.(res.exercise);
      }
      await refresh();
      onClose();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  async function toggleArchive() {
    setBusy(true);
    try {
      await api.patch(`/exercises/${exercise.id}`, { archived: !exercise.archived });
      toast(t(exercise.archived ? 'Ejercicio recuperado' : 'Ejercicio archivado'));
      await refresh(); onClose();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm(t('¿Borrar "{name}" y todo su historial? No se puede deshacer.', { name: exercise.name }))) return;
    setBusy(true);
    try { await api.del(`/exercises/${exercise.id}`); toast(t('Ejercicio borrado')); await refresh(); onClose(); onDeleted?.(); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t(editing ? 'Editar ejercicio' : 'Nuevo ejercicio')}
      footer={<button className="btn primary block lg" onClick={save} disabled={busy}>{t(editing ? 'Guardar' : 'Añadir ejercicio')}</button>}>
      <div className="field">
        <label>{t('Nombre')}</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Ej. Press banca')} autoFocus={!editing} maxLength={80} />
      </div>
      <div className="field">
        <label>{t('Grupo muscular')}</label>
        <div className="chips wrap">
          {groups.map((g) => (
            <button key={g.id} type="button" className={`chip ${groupId === g.id ? 'active' : ''}`} onClick={() => setGroupId(g.id)}>
              <span className="dot" style={{ background: groupColor(g) }} />{g.name}
            </button>
          ))}
          <button type="button" className={`chip ${groupId === null ? 'active' : ''}`} onClick={() => setGroupId(null)}>{t('Sin grupo')}</button>
        </div>
      </div>
      <div className="field">
        <label>{t('Material')} <span className="dim" style={{ fontWeight: 500 }}>{t('(opcional)')}</span></label>
        <div className="chips wrap">
          {EQUIPMENT.map((eq) => (
            <button key={eq.id} type="button" className={`chip ${equipment === eq.id ? 'active' : ''}`} onClick={() => setEquipment(equipment === eq.id ? '' : eq.id)}>{eq.label}</button>
          ))}
        </div>
      </div>
      {!editing && (
        <>
          <div className="label">{t('Récord actual (opcional)')}</div>
          <div className="grid2" style={{ gap: 12 }}>
            <div className="field"><Stepper value={weight} onChange={setWeight} step={2.5} decimals={2} unit="kg" placeholder="0" /></div>
            <div className="field"><Stepper value={reps} onChange={setReps} step={1} unit={t('reps')} placeholder="0" /></div>
          </div>
          <div className="small dim" style={{ marginTop: -8, marginBottom: 16 }}>{t('Para ejercicios con peso corporal deja el peso en 0.')}</div>
        </>
      )}
      <div className="field">
        <label>{t('Notas')} <span className="dim" style={{ fontWeight: 500 }}>{t('(opcional)')}</span></label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('Ajustes de máquina, técnica…')} maxLength={500} style={{ minHeight: 60 }} />
      </div>
      {editing && (
        <div className="row" style={{ gap: 10 }}>
          <button className="btn grow" onClick={toggleArchive} disabled={busy}><Archive />{t(exercise.archived ? 'Desarchivar' : 'Archivar')}</button>
          <button className="btn danger grow" onClick={remove} disabled={busy}><Trash />{t('Borrar')}</button>
        </div>
      )}
    </Sheet>
  );
}
