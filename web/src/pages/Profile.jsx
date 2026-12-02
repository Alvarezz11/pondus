import { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { api } from '../api.js';
import Sheet from '../components/Sheet.jsx';
import Stepper from '../components/Stepper.jsx';
import { Check, ChevronDown, ChevronRight, ChevronUp, Download, Layers, Lock, Logout, Monitor, Moon, Note, Plus, Sun, Trash, Users } from '../components/Icons.jsx';
import { ACCENTS, THEMES, applyAppearance } from '../theme.js';
import GoogleButton from '../components/GoogleButton.jsx';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '../config.js';
import { fmtKg, GROUP_COLORS, groupColor, todayStr } from '../utils.js';

export default function Profile() {
  const { user, setUser, logout, toast, refresh } = useStore();
  const [name, setName] = useState(user.display_name);
  const [goal, setGoal] = useState(user.weekly_goal);
  const [sheet, setSheet] = useState(null);
  const dirty = name.trim() !== user.display_name || Number(goal) !== user.weekly_goal;
  const [googleId, setGoogleId] = useState(null);
  useEffect(() => { api.get('/auth/status').then((r) => setGoogleId(r.googleClientId)).catch(() => {}); }, []);
  async function linkGoogle(credential) {
    try { const r = await api.post('/me/google', { credential }); setUser(r.user); toast('Cuenta de Google vinculada'); }
    catch (e) { toast(e.message, 'error'); }
  }

  async function patchMe(body, msg) {
    try {
      const r = await api.patch('/me', body);
      setUser(r.user);
      if (msg) toast(msg);
      return r.user;
    } catch (e) { toast(e.message, 'error'); }
  }
  async function saveProfile() {
    const u = await patchMe({ display_name: name, weekly_goal: Number(goal) || 0 }, 'Guardado');
    if (u) { setName(u.display_name); setGoal(u.weekly_goal); refresh(); }
  }
  // cambio instantáneo de apariencia (optimista)
  const setAppearance = (patch) => {
    const next = { theme: patch.theme ?? user.theme, accent: patch.accent ?? user.accent };
    applyAppearance(next.theme, next.accent);
    setUser({ ...user, ...next });
    patchMe(next);
  };

  const items = [
    { key: 'groups', icon: Layers, label: 'Grupos musculares' },
    { key: 'import', icon: Note, label: 'Importar desde el bloc' },
    { key: 'export', icon: Download, label: 'Exportar copia de seguridad', href: '/api/export' },
    ...(!user.google ? [{ key: 'password', icon: Lock, label: 'Cambiar contraseña' }] : []),
    ...(user.is_admin ? [{ key: 'users', icon: Users, label: 'Usuarios' }] : []),
  ];

  return (
    <div className="page narrow">
      <div className="page-head">
        <div className="row" style={{ gap: 14 }}>
          <span className="avatar lg">{user.display_name.charAt(0).toUpperCase()}</span>
          <div>
            <h1 className="title">{user.display_name}</h1>
            <div className="small muted">@{user.username}{user.is_admin ? ' · admin' : ''}</div>
          </div>
        </div>
      </div>

      <div className="cols two">
        <div className="card">
          <div className="h2" style={{ marginBottom: 16 }}>Apariencia</div>
          <div className="field">
            <span className="label">Tema</span>
            <div className="seg full">
              {THEMES.map((t) => {
                const Icon = t.id === 'dark' ? Moon : t.id === 'light' ? Sun : Monitor;
                return (
                  <button key={t.id} className={user.theme === t.id ? 'on' : ''} onClick={() => setAppearance({ theme: t.id })}>
                    <span className="row" style={{ gap: 6, justifyContent: 'center' }}><Icon style={{ width: 15, height: 15 }} />{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <span className="label">Color · {ACCENTS[user.accent]?.label}</span>
            <div className="swatches">
              {Object.entries(ACCENTS).map(([id, a]) => (
                <button key={id} className={user.accent === id ? 'on' : ''} style={{ background: a.color, color: a.on }}
                  onClick={() => setAppearance({ accent: id })} aria-label={a.label} title={a.label}>
                  {user.accent === id && <Check />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="h2" style={{ marginBottom: 16 }}>Tu cuenta</div>
          <div className="field">
            <label>Nombre</label>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </div>
          <button className="between" style={{ width: '100%', textAlign: 'left', marginBottom: Number(goal) > 0 ? 10 : 0 }}
            onClick={() => setGoal(Number(goal) > 0 ? 0 : 3)}>
            <span><span style={{ fontWeight: 600, display: 'block' }}>Objetivo semanal</span><span className="small muted">Días que quieres ir cada semana</span></span>
            <span className={`switch ${Number(goal) > 0 ? 'on' : ''}`} />
          </button>
          {Number(goal) > 0 && <Stepper value={goal} onChange={(v) => setGoal(v === '' ? '' : Math.max(1, Math.min(7, v)))} min={1} max={7} unit="días" />}
          {dirty && <button className="btn primary block" style={{ marginTop: 14 }} onClick={saveProfile}>Guardar</button>}
        </div>
      </div>

      <div className="list mt">
        {items.map((it) => {
          const Icon = it.icon;
          const inner = (<>
            <Icon style={{ width: 20, height: 20, color: 'var(--text-2)' }} />
            <div className="grow t">{it.label}</div>
            <ChevronRight style={{ width: 18, height: 18, color: 'var(--text-3)' }} />
          </>);
          return it.href
            ? <a key={it.key} className="item" href={it.href} download={`pondus-${user.username}-${todayStr()}.json`}>{inner}</a>
            : <button key={it.key} className="item" onClick={() => setSheet(it.key)}>{inner}</button>;
        })}
      </div>

      {googleId && !user.google && (
        <div className="card mt">
          <div className="h2" style={{ marginBottom: 4 }}>Vincular con Google</div>
          <div className="small muted" style={{ marginBottom: 14 }}>Así podrás entrar con tu cuenta de Google además de con tu contraseña.</div>
          <GoogleButton clientId={googleId} mode="popup" text="signin_with" onCredential={linkGoogle} />
        </div>
      )}
      {user.google && <div className="small muted center mt">Cuenta vinculada con Google{user.email ? ` (${user.email})` : ''}</div>}
      <button className="btn block danger mt" onClick={logout}><Logout /> Cerrar sesión</button>
      {!user.is_admin && <button className="link center" style={{ display: 'block', margin: '16px auto 0', color: 'var(--text-3)', fontWeight: 500 }} onClick={() => setSheet('delete')}>Eliminar mi cuenta</button>}
      <div className="small dim center mt-lg">{APP_NAME} {APP_VERSION} · {APP_TAGLINE}</div>

      <GroupsSheet open={sheet === 'groups'} onClose={() => setSheet(null)} />
      <ImportSheet open={sheet === 'import'} onClose={() => setSheet(null)} />
      <PasswordSheet open={sheet === 'password'} onClose={() => setSheet(null)} />
      {user.is_admin && <UsersSheet open={sheet === 'users'} onClose={() => setSheet(null)} />}
      {!user.is_admin && <DeleteAccountSheet open={sheet === 'delete'} onClose={() => setSheet(null)} google={user.google} />}
    </div>
  );
}

function GroupsSheet({ open, onClose }) {
  const { groups, refresh, toast } = useStore();
  const [editing, setEditing] = useState(null); // {id?, name, color_idx}
  const [busy, setBusy] = useState(false);

  async function move(i, d) {
    const ids = groups.map((g) => g.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await api.post('/groups/reorder', { ids }).catch((e) => toast(e.message, 'error'));
    refresh();
  }
  async function save() {
    if (!editing.name.trim()) return toast('Pon un nombre', 'error');
    setBusy(true);
    try {
      if (editing.id) await api.patch(`/groups/${editing.id}`, { name: editing.name, color_idx: editing.color_idx });
      else await api.post('/groups', { name: editing.name, color_idx: editing.color_idx });
      await refresh(); setEditing(null);
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }
  async function remove() {
    if (!confirm(`¿Borrar el grupo "${editing.name}"? Sus ejercicios quedarán "Sin grupo".`)) return;
    setBusy(true);
    try { await api.del(`/groups/${editing.id}`); await refresh(); setEditing(null); toast('Grupo borrado'); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  if (editing) {
    return (
      <Sheet open={open} onClose={() => setEditing(null)} title={editing.id ? 'Editar grupo' : 'Nuevo grupo'}
        footer={<>
          {editing.id && <button className="btn danger" onClick={remove} disabled={busy} aria-label="Borrar"><Trash /></button>}
          <button className="btn primary block lg" onClick={save} disabled={busy}>Guardar</button>
        </>}>
        <div className="field"><label>Nombre</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={40} autoFocus /></div>
        <div className="field">
          <label>Color</label>
          <div className="swatches">
            {GROUP_COLORS.map((c, i) => (
              <button key={c} className={editing.color_idx === i ? 'on' : ''} style={{ background: c, width: 32, height: 32 }} onClick={() => setEditing({ ...editing, color_idx: i })} aria-label={`Color ${i + 1}`} />
            ))}
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="Grupos musculares"
      footer={<button className="btn block lg" onClick={() => setEditing({ name: '', color_idx: groups.length % 8 })}><Plus /> Nuevo grupo</button>}>
      <div className="list">
        {groups.map((g, i) => (
          <div key={g.id} className="item" style={{ minHeight: 54, padding: '8px 10px 8px 16px' }}>
            <span className="dot" style={{ background: groupColor(g), width: 12, height: 12 }} />
            <button className="grow t" style={{ textAlign: 'left', padding: '8px 0' }} onClick={() => setEditing({ id: g.id, name: g.name, color_idx: g.color_idx })}>{g.name}</button>
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir"><ChevronUp /></button>
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => move(i, 1)} disabled={i === groups.length - 1} aria-label="Bajar"><ChevronDown /></button>
          </div>
        ))}
      </div>
      <div className="small dim" style={{ marginTop: 10 }}>Toca un grupo para renombrarlo o cambiar su color.</div>
    </Sheet>
  );
}

const IMPORT_EXAMPLE = `ESPALDA
Jalón al pecho - 70 kg x 8
Remo con barra - 60 kg x 10
Dominadas x 12

PECHO
Press banca 80 kg 6 reps`;

function ImportSheet({ open, onClose }) {
  const { refresh, toast } = useStore();
  const [text, setText] = useState('');
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) { setText(''); setPreview(null); } }, [open]);

  async function doPreview() {
    setBusy(true);
    try { const r = await api.post('/import', { text, preview: true }); setPreview(r.items); }
    catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }
  async function doImport() {
    setBusy(true);
    try {
      const r = await api.post('/import', { text, date: todayStr() });
      const st = r.stats;
      toast(`Importado: ${st.exercises} ejercicios, ${st.records} récords${st.groups ? `, ${st.groups} grupos nuevos` : ''}`, 'info', 4000);
      await refresh(); onClose();
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }

  const exCount = preview?.filter((i) => i.type === 'exercise').length ?? 0;

  return (
    <Sheet open={open} onClose={onClose} title="Importar bloc"
      footer={preview
        ? <><button className="btn" onClick={() => setPreview(null)} disabled={busy}>Editar</button><button className="btn primary block lg" onClick={doImport} disabled={busy || !exCount}>Importar {exCount}</button></>
        : <button className="btn primary block lg" onClick={doPreview} disabled={busy || !text.trim()}>Revisar</button>}>
      {!preview ? (
        <>
          <div className="small muted" style={{ marginBottom: 12 }}>
            Pega el texto del bloc tal cual. Las líneas sin números son <b style={{ color: 'var(--text)' }}>grupos</b>; las líneas con números son <b style={{ color: 'var(--text)' }}>ejercicio + récord</b>.
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={IMPORT_EXAMPLE} style={{ minHeight: 260, fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 14 }} />
          <div className="small dim" style={{ marginTop: 8 }}>Si un ejercicio ya existe, solo se añade la marca si mejora tu PR.</div>
        </>
      ) : (
        <>
          <div className="small muted" style={{ marginBottom: 12 }}>Esto es lo que se va a importar (con fecha de hoy):</div>
          {preview.length === 0 && <div className="empty">No se ha reconocido nada. Revisa el formato.</div>}
          {preview.map((it, i) => it.type === 'group'
            ? <div key={i} className="h2 accent" style={{ margin: '14px 0 6px' }}>{it.name}</div>
            : (
              <div key={i} className="between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span className="ellipsis">{it.name}</span>
                <span className="num" style={{ fontWeight: 700, fontSize: 18 }}>{it.weight > 0 ? `${fmtKg(it.weight)} kg × ${it.reps}` : `${it.reps} reps`}</span>
              </div>
            ))}
        </>
      )}
    </Sheet>
  );
}

function PasswordSheet({ open, onClose }) {
  const { toast } = useStore();
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [next2, setNext2] = useState('');
  useEffect(() => { if (open) { setCur(''); setNext(''); setNext2(''); } }, [open]);
  async function save() {
    if (next !== next2) return toast('Las contraseñas no coinciden', 'error');
    try { await api.post('/me/password', { current: cur, next }); toast('Contraseña cambiada'); onClose(); }
    catch (e) { toast(e.message, 'error'); }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Cambiar contraseña" footer={<button className="btn primary block lg" onClick={save} disabled={!cur || !next}>Guardar</button>}>
      <div className="field"><label>Contraseña actual</label><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>
      <div className="field"><label>Nueva contraseña</label><input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" maxLength={72} /><div className="small dim" style={{ marginTop: 6 }}>Mínimo 8 caracteres. Se cerrarán tus otras sesiones.</div></div>
      <div className="field"><label>Repite la nueva</label><input type="password" value={next2} onChange={(e) => setNext2(e.target.value)} autoComplete="new-password" /></div>
    </Sheet>
  );
}

function UsersSheet({ open, onClose }) {
  const { user, toast } = useStore();
  const [users, setUsers] = useState([]);
  const [allowSignup, setAllowSignup] = useState(true);
  const [reset, setReset] = useState(null); // {user, password}
  const load = () => {
    api.get('/users').then((r) => setUsers(r.users)).catch((e) => toast(e.message, 'error'));
    api.get('/admin/settings').then((r) => setAllowSignup(r.allowSignup)).catch(() => {});
  };
  useEffect(() => { if (open) { load(); setReset(null); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleSignup() {
    try { const r = await api.patch('/admin/settings', { allowSignup: !allowSignup }); setAllowSignup(r.allowSignup); }
    catch (e) { toast(e.message, 'error'); }
  }
  async function doReset() {
    try { await api.post(`/users/${reset.user.id}/password`, { password: reset.password }); toast('Contraseña restablecida'); setReset(null); }
    catch (e) { toast(e.message, 'error'); }
  }
  async function remove(u) {
    if (!confirm(`¿Borrar la cuenta "${u.username}" y TODOS sus datos? No se puede deshacer.`)) return;
    try { await api.del(`/users/${u.id}`); toast('Cuenta borrada'); load(); }
    catch (e) { toast(e.message, 'error'); }
  }

  if (reset) {
    return (
      <Sheet open={open} onClose={() => setReset(null)} eyebrow={`@${reset.user.username}`} title="Nueva contraseña"
        footer={<button className="btn primary block lg" onClick={doReset} disabled={reset.password.length < 8}>Guardar</button>}>
        <div className="field"><label>Contraseña nueva</label>
          <input type="password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} autoComplete="new-password" maxLength={72} autoFocus />
          <div className="small dim" style={{ marginTop: 6 }}>Mínimo 8 caracteres. Se cerrarán sus sesiones abiertas.</div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="Usuarios">
      <button className="card between" style={{ width: '100%', textAlign: 'left', marginBottom: 14 }} onClick={toggleSignup}>
        <span><span style={{ fontWeight: 600, display: 'block' }}>Permitir nuevas cuentas</span><span className="small muted">Tus amigos pueden registrarse desde la app</span></span>
        <span className={`switch ${allowSignup ? 'on' : ''}`} />
      </button>
      <div className="list">
        {users.map((u) => (
          <div key={u.id} className="item">
            <span className="avatar" style={{ width: 32, height: 32, fontSize: 17 }}>{u.display_name.charAt(0).toUpperCase()}</span>
            <div className="grow">
              <div className="t ellipsis">{u.display_name}{u.is_admin && <span className="badge" style={{ height: 20, marginLeft: 6 }}>Admin</span>}</div>
              <div className="s">@{u.username}{u.google ? ' · Google' : ''}</div>
            </div>
            {u.id !== user.id && <>
              {!u.google && <button className="btn sm" onClick={() => setReset({ user: u, password: '' })}>Contraseña</button>}
              <button className="icon-btn plain" style={{ width: 34, height: 34, color: 'var(--danger)' }} onClick={() => remove(u)} aria-label="Borrar"><Trash /></button>
            </>}
          </div>
        ))}
      </div>
      <div className="small dim" style={{ marginTop: 10 }}>Solo tú eres administrador. Cada persona ve únicamente sus propios datos.</div>
    </Sheet>
  );
}

function DeleteAccountSheet({ open, onClose, google }) {
  const { toast, setUser } = useStore();
  const [pw, setPw] = useState('');
  useEffect(() => { if (open) setPw(''); }, [open]);
  async function del() {
    if (!confirm('Se borrarán tu cuenta y todos tus datos. ¿Seguro?')) return;
    try { await api.del('/me', { password: pw }); setUser(null); location.hash = '#/'; }
    catch (e) { toast(e.message, 'error'); }
  }
  return (
    <Sheet open={open} onClose={onClose} title="Eliminar cuenta"
      footer={<button className="btn danger block lg" onClick={del} disabled={!google && !pw}>Eliminar definitivamente</button>}>
      <div className="muted" style={{ marginBottom: 16 }}>Se borrarán tus ejercicios, récords y calendario. No se puede deshacer.</div>
      {!google && <div className="field"><label>Confirma con tu contraseña</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>}
    </Sheet>
  );
}
