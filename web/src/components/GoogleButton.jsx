import { useEffect, useRef } from 'react';
import { getLang } from '../i18n.js';

let loading = null;
function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'https://accounts.google.com/gsi/client';
      sc.async = true;
      sc.onload = resolve;
      sc.onerror = reject;
      document.head.appendChild(sc);
    });
  }
  return loading;
}

/**
 * Botón oficial de Google.
 * mode="redirect": inicia sesión volviendo a /api/auth/google/redirect (funciona en la app instalada).
 * mode="popup": devuelve el credential a onCredential (para vincular la cuenta desde Ajustes).
 */
export default function GoogleButton({ clientId, mode = 'redirect', onCredential, text = 'continue_with' }) {
  const ref = useRef(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  useEffect(() => {
    let cancelled = false;
    loadGsi().then(() => {
      if (cancelled || !ref.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: mode,
        ...(mode === 'redirect' ? { login_uri: `${location.origin}/api/auth/google/redirect` } : { callback: (r) => cb.current?.(r.credential) }),
      });
      const dark = document.documentElement.dataset.theme !== 'light';
      window.google.accounts.id.renderButton(ref.current, {
        theme: dark ? 'filled_black' : 'outline', size: 'large', shape: 'pill', text, locale: getLang(),
        width: Math.min(360, ref.current.offsetWidth || 320),
      });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [clientId, mode, text]);
  return <div ref={ref} style={{ display: 'flex', justifyContent: 'center', minHeight: 44, width: '100%' }} />;
}
