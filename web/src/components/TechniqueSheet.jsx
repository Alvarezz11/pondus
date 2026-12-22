import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import { Search } from './Icons.jsx';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { filtrar, parecidos, useCatalogo } from '../tecnica/index.js';
import { t } from '../i18n.js';

/** Elegir qué ejercicio del catálogo corresponde al mío */
export default function TechniqueSheet({ open, onClose, exercise, onLinked }) {
  const { groupById, refresh, toast } = useStore();
  const cat = useCatalogo(open);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setQ(''); }, [open]);

  async function elegir(id) {
    setBusy(true);
    try {
      await api.patch(`/exercises/${exercise.id}`, { tecnica: id });
      await refresh();
      onClose();
      if (id) onLinked?.(id);
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  let lista = [];
  if (cat && open) {
    const sug = parecidos(cat, exercise, groupById.get(exercise.group_id)?.name);
    lista = q.trim() ? filtrar(cat, cat.lista, q).slice(0, 40) : sug.slice(0, 5);
    if (!q.trim() && !lista.length) lista = cat.lista.slice(0, 20);
  }
  return (
    <Sheet open={open} onClose={onClose} eyebrow={exercise?.name} title={t('¿Cuál es tu ejercicio?')}
      footer={exercise?.tecnica ? <button className="btn block ghost" style={{ color: 'var(--text-2)' }} disabled={busy} onClick={() => elegir('')}>{t('Quitar la técnica')}</button> : null}>
      <div className="search" style={{ marginBottom: 8 }}><Search /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Buscar en el catálogo…')} style={{ background: 'var(--surface-2)' }} /></div>
      {!cat && <div className="spinner" />}
      {cat && lista.length === 0 && <div className="empty">{t('Sin resultados.')}</div>}
      {lista.map((e) => (
        <button key={e.id} className="picker-item" disabled={busy} onClick={() => elegir(e.id)}>
          <img className="tec" src={`${cat.carpeta}${e.id}-m.webp`} alt="" width="52" height="52" loading="lazy" />
          <div className="grow">
            <div style={{ fontWeight: 600 }}>{cat.tx(e.nombre)}</div>
            <div className="small dim">{e.principal.map(cat.tm).join(', ')}</div>
          </div>
        </button>
      ))}
    </Sheet>
  );
}
