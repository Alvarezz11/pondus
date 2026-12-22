import { useLayoutEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from '../components/Icons.jsx';
import TechniqueSheet from '../components/TechniqueSheet.jsx';
import { useStore } from '../store.jsx';
import { filtrar, useCatalogo } from '../tecnica/index.js';
import { t, tp } from '../i18n.js';

const GRUPOS = ['Todos', 'Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Pierna', 'Core', 'Antebrazo'];
const MATERIALES = [['', 'Todo'], ['barra', 'Barra'], ['mancuernas', 'Mancuernas'], ['polea', 'Polea'], ['maquina', 'Máquina'], ['corporal', 'Corporal'], ['otro', 'Otros']];
const memo = { q: '', grupo: 'Todos', material: '', y: 0 }; // para volver a la lista donde estaba

export default function Tecnica() {
  const cat = useCatalogo();
  const [f, setF] = useState({ q: memo.q, grupo: memo.grupo, material: memo.material });
  const pon = (x) => setF((v) => { const n = { ...v, ...x }; Object.assign(memo, n, { y: 0 }); return n; });
  useLayoutEffect(() => { if (cat && memo.y) window.scrollTo(0, memo.y); }, [cat]);
  if (!cat) return <div className="page"><div className="spinner" /></div>;

  const vale = new Set(filtrar(cat, cat.lista, f.q).filter((e) => (!f.material || e.material === f.material) && (f.grupo === 'Todos' || e.mov.grupo === f.grupo)));
  const movs = cat.movimientos.map((m) => ({ m, vs: cat.lista.filter((e) => e.mov === m && vale.has(e)) })).filter((x) => x.vs.length);
  return (
    <div className="page">
      <div className="page-head" style={{ alignItems: 'center', justifyContent: 'flex-start', gap: 14 }}>
        <a className="icon-btn" href="#/ejercicios" aria-label={t('Volver')}><ChevronLeft /></a>
        <div><div className="kicker" style={{ marginBottom: 2 }}>{tp(vale.size, '1 ejercicio', '{n} ejercicios')}</div><h1 className="title">{t('Cómo se hace')}</h1></div>
      </div>
      <div className="search"><Search /><input value={f.q} onChange={(e) => pon({ q: e.target.value })} placeholder={t('Buscar en el catálogo…')} type="search" /></div>
      <div className="chips" style={{ marginTop: 10 }}>
        {GRUPOS.map((g) => <button key={g} className={`chip ${f.grupo === g ? 'active' : ''}`} aria-pressed={f.grupo === g} onClick={() => pon({ grupo: g })}>{cat.tm(g)}</button>)}
      </div>
      <div className="chips" style={{ marginTop: 6, marginBottom: 14 }}>
        {MATERIALES.map(([id, n]) => <button key={n} className="chip linea" aria-pressed={f.material === id} onClick={() => pon({ material: id })}>{cat.tv(n)}</button>)}
      </div>
      {movs.length === 0 ? <div className="empty">{t('Sin resultados.')}</div> : (
        <div className="list">
          {movs.map(({ m, vs }) => (
            <a key={m.nombre} className="item tec-item" href={`#/tecnica/${vs[0].id}`} onClick={() => { memo.y = window.scrollY; }}>
              <img className="tec" src={`${cat.carpeta}${vs[0].id}-m.webp`} alt="" width="76" height="76" loading="lazy" />
              <div className="grow">
                <div className="t">{cat.tx(vs.length === 1 ? vs[0].nombre : m.nombre)}</div>
                <div className="s">{vs.length === 1 ? vs[0].principal.map(cat.tm).join(', ') : vs.map((v) => cat.tv(v.variante)).join(' · ')}</div>
              </div>
              <ChevronRight style={{ width: 18, height: 18, color: 'var(--text-3)', flexShrink: 0 }} />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function TecnicaDetalle({ id }) {
  const cat = useCatalogo();
  const { exerciseById } = useStore();
  const [sel, setSel] = useState(id);
  const [grande, setGrande] = useState(false);
  const [cambiando, setCambiando] = useState(false);
  const [mioId] = useState(() => Number((location.hash.match(/[?&]ej=(\d+)/) || [])[1]) || 0); // abierto desde un ejercicio propio
  const mio = exerciseById.get(mioId);
  if (!cat) return <div className="page"><div className="spinner" /></div>;
  const e = cat.porId.get(sel);
  const volver = mio ? `#/ejercicios/${mio.id}` : '#/tecnica';
  if (!e) return <div className="page"><a className="icon-btn" href={volver} aria-label={t('Volver')}><ChevronLeft /></a><div className="empty">{t('Sin resultados.')}</div></div>;
  const m = e.mov;
  const tira = (k) => ({ backgroundImage: `url(${cat.carpeta}${e.id}.webp)`, backgroundPosition: `${k * 50}% 0` });
  const nombre = cat.tx(e.nombre);
  return (
    <div className="page">
      <div className="page-head" style={{ alignItems: 'center', justifyContent: 'flex-start', gap: 14 }}>
        <a className="icon-btn" href={volver} aria-label={t('Volver')}><ChevronLeft /></a>
        <div style={{ minWidth: 0 }}><div className="kicker" style={{ marginBottom: 2 }}>{cat.tm(m.grupo)}</div><h1 className="title" style={{ fontSize: 23 }}>{nombre}</h1></div>
      </div>
      {m.ejercicios.length > 1 && (
        <div className="chips" style={{ marginBottom: 12 }}>
          {m.ejercicios.map((v) => <button key={v.id} className={`chip ${v.id === e.id ? 'active' : ''}`} aria-pressed={v.id === e.id} onClick={() => setSel(v.id)}>{cat.tv(v.variante)}</button>)}
        </div>
      )}
      <div className={`posturas ${grande || e.una ? 'una' : ''}`}>
        {(e.una ? ['Postura'] : ['Postura inicial', 'Ejecución']).map((p, k) => (
          <button key={p} className="card" onClick={() => setGrande((g) => !g)} aria-label={`${nombre}: ${t(p)}. ${t(grande ? 'Reducir' : 'Ampliar')}`}>
            <span className="tira tec" style={tira(k)} />
            <span className="pie"><b className="num accent">{k + 1}</b>{t(p)}</span>
          </button>
        ))}
      </div>
      <div className="card musculos mt">
        <span className="tira tec" role="img" aria-label={t('Músculos trabajados, de frente y de espaldas')} style={tira(2)} />
        <div className="grow">
          <div className="small muted leyenda"><i />{t('Principal')}</div><div style={{ fontWeight: 600 }}>{e.principal.map(cat.tm).join(', ')}</div>
          {e.ayudan.length > 0 && <><div className="small muted leyenda" style={{ marginTop: 12 }}><i className="sec" />{t('Ayudan')}</div><div className="small">{e.ayudan.map(cat.tm).join(', ')}</div></>}
        </div>
      </div>
      <div className="card">
        <div className="h2" style={{ marginBottom: 12 }}>{t('Cómo se hace')}</div>
        {m.pasos.map((p, i) => <div key={p} className="paso"><b className="num accent">{i + 1}</b><span>{cat.tx(p)}</span></div>)}
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 14, paddingTop: 12 }}><div className="small muted">{t('Fallo típico')}</div>{cat.tx(m.fallo)}</div>
      </div>
      {mio && <div className="center mt"><button className="link" style={{ color: 'var(--text-2)', padding: 12 }} onClick={() => setCambiando(true)}>{t('No es este ejercicio')}</button></div>}
      {mio && <TechniqueSheet open={cambiando} onClose={() => setCambiando(false)} exercise={mio} onLinked={(x) => { setSel(x); window.scrollTo(0, 0); }} />}
    </div>
  );
}
