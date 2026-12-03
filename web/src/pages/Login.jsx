import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { Logo } from '../components/Icons.jsx';
import { APP_NAME } from '../config.js';
import { t } from '../i18n.js';
import GoogleButton from '../components/GoogleButton.jsx';

export default function Login() {
  const { login } = useStore();
  const [status, setStatus] = useState(null);
  const [mode, setMode] = useState('login'); // login | register
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ge = new URLSearchParams(location.search).get('gerror');
    if (ge) {
      setError(ge === 'closed' ? t('El registro de nuevas cuentas está cerrado.') : t('No se pudo entrar con Google. Inténtalo de nuevo.'));
      history.replaceState(null, '', '/' + location.hash);
    }
    api.get('/auth/status').then((r) => { setStatus(r); if (r.needsSetup) setMode('register'); })
      .catch((e) => { setStatus({}); setError(e.message); });
  }, []);

  const registering = mode === 'register';

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (registering && password !== password2) return setError(t('Las contraseñas no coinciden'));
    setBusy(true);
    try {
      const r = registering
        ? await api.post('/auth/register', { username, display_name: displayName || username, password })
        : await api.post('/auth/login', { username, password });
      await login(r.user);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  return (
    <form className="login" onSubmit={submit}>
      <div className="logo"><Logo /></div>
      <div className="brand">{APP_NAME}</div>
      <div className="muted" style={{ marginTop: 8, marginBottom: 28 }}>
        {t(status?.needsSetup ? 'Crea tu cuenta. Serás el administrador.' : registering ? 'Crea tu cuenta para empezar.' : 'Tus récords, tus días, tu progreso.')}
      </div>

      {registering && (
        <div className="field">
          <label>{t('Tu nombre')}</label>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" maxLength={60} />
        </div>
      )}
      <div className="field">
        <label>{t('Usuario')}</label>
        <input value={username} onChange={(e) => setUsername(e.target.value.trim())} autoCapitalize="none" autoCorrect="off" autoComplete="username" maxLength={30} required />
      </div>
      <div className="field">
        <label>{t('Contraseña')}</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={registering ? 'new-password' : 'current-password'} maxLength={72} required />
        {registering && <div className="small dim" style={{ marginTop: 6 }}>{t('Mínimo 8 caracteres.')}</div>}
      </div>
      {registering && (
        <div className="field">
          <label>{t('Repite la contraseña')}</label>
          <input type="password" value={password2} onChange={(e) => setPassword2(e.target.value)} autoComplete="new-password" maxLength={72} required />
        </div>
      )}
      {error && <div className="error-text">{error}</div>}
      <button className="btn primary block lg" disabled={busy || !status}>{t(registering ? 'Crear cuenta' : 'Entrar')}</button>

      {status?.googleClientId && (
        <>
          <div className="row small dim" style={{ margin: '18px 0', gap: 12 }}><span className="grow" style={{ height: 1, background: 'var(--border)' }} />{t('o')}<span className="grow" style={{ height: 1, background: 'var(--border)' }} /></div>
          <GoogleButton clientId={status.googleClientId} />
        </>
      )}

      {status && !status.needsSetup && (
        <div className="small muted center" style={{ marginTop: 22 }}>
          {registering
            ? <>{t('¿Ya tienes cuenta?')} <button type="button" className="link" onClick={() => { setMode('login'); setError(''); }}>{t('Entra')}</button></>
            : status.allowSignup
              ? <>{t('¿Eres nuevo?')} <button type="button" className="link" onClick={() => { setMode('register'); setError(''); }}>{t('Crea tu cuenta')}</button></>
              : t('El registro de nuevas cuentas está cerrado.')}
        </div>
      )}

    </form>
  );
}
