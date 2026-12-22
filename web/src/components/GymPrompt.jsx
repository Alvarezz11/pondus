import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { groupColor } from '../utils.js';
import { t } from '../i18n.js';

/** Tras batir un récord sin haber apuntado el día: "¿Estás en el gym?" */
export default function GymPrompt() {
  const { gymAsk, setGymAsk, groups, refresh, toast } = useStore();
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setIds(gymAsk?.group_id ? [gymAsk.group_id] : []); }, [gymAsk]);

  const no = () => {
    try { localStorage.setItem('pondus:gym-no', gymAsk.date); } catch { /* sin almacenamiento */ }
    setGymAsk(null);
  };
  async function si() {
    setBusy(true);
    try {
      await api.put(`/workouts/${gymAsk.date}`, { group_ids: ids });
      toast(`💪 ${t('¡Día apuntado!')}`);
      setGymAsk(null);
      await refresh();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  return (
    <Sheet open={!!gymAsk} onClose={no} title={t('¿Estás en el gym?')}
      footer={<div className="grow">
        <button className="btn primary block lg" onClick={si} disabled={busy}>{t('Sí, apuntar hoy')}</button>
        <button className="btn ghost block" style={{ marginTop: 6, color: 'var(--text-2)' }} onClick={no} disabled={busy}>{t('Ahora no')}</button>
      </div>}>
      <div className="muted" style={{ marginBottom: 18 }}>{t('Hoy aún no está en tu calendario.')}</div>
      <div className="field" style={{ marginBottom: 4 }}>
        <label>{t('¿Qué entrenaste?')}</label>
        <div className="chips wrap">
          {groups.map((g) => {
            const on = ids.includes(g.id);
            return (
              <button key={g.id} type="button" className="chip" aria-pressed={on} onClick={() => setIds((x) => (on ? x.filter((i) => i !== g.id) : [...x, g.id]))}
                style={on ? { background: groupColor(g) + '2e', borderColor: groupColor(g), fontWeight: 600 } : { background: 'var(--surface-2)' }}>
                <span className="dot" style={{ background: groupColor(g) }} />{g.name}
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
