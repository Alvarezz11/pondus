import { useEffect, useState } from 'react';
import { Logo, Download } from './Icons.jsx';
import { t } from '../i18n.js';
import Rich from './Rich.jsx';
import { APP_NAME } from '../config.js';

export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isMobile = () => isIOS() || /android/i.test(navigator.userAgent);
const inAppBrowser = () => /instagram|fban|fbav|whatsapp|line\/|tiktok|telegram/i.test(navigator.userAgent);
const isSafariIOS = () => isIOS() && /safari/i.test(navigator.userAgent) && !/crios|fxios|edgios|opios/i.test(navigator.userAgent);

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; });

/** En el navegador del móvil, Pondus solo se instala: se usa desde el icono de la pantalla de inicio. */
export function shouldShowInstallGate() {
  if (!isMobile() || isStandalone()) return false;
  return true;
}

function Step({ n, children }) {
  return (
    <div className="row" style={{ alignItems: 'flex-start', gap: 14, marginTop: 16 }}>
      <span className="num" style={{ width: 30, height: 30, borderRadius: 10, background: 'var(--accent)', color: 'var(--on-accent)', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18, flexShrink: 0 }}>{n}</span>
      <div style={{ paddingTop: 4 }}>{children}</div>
    </div>
  );
}

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: '-3px', color: 'var(--accent-text)' }}>
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
  </svg>
);

export default function InstallGate() {
  const [canPrompt, setCanPrompt] = useState(!!deferredPrompt);
  useEffect(() => {
    const on = (e) => { e.preventDefault(); deferredPrompt = e; setCanPrompt(true); };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);
  const ios = isIOS();

  return (
    <div className="login">
      <div className="logo"><Logo /></div>
      <div className="brand">{APP_NAME}</div>
      <div className="muted" style={{ marginTop: 8, marginBottom: 8, fontSize: 17 }}>{t('Instala la app en tu móvil para empezar.')}</div>

      {inAppBrowser() ? (
        <div className="card mt">
          <Rich s="Estás dentro de otra app. Abre **{host}** en **{browser}** para poder instalarla." host={location.host} browser={ios ? 'Safari' : 'Chrome'} />
        </div>
      ) : ios ? (
        <div className="card mt">
          {!isSafariIOS() && <div className="small" style={{ marginBottom: 6, color: 'var(--danger)' }}><Rich s="En iPhone solo se puede instalar desde **Safari**." /></div>}
          <Step n="1"><Rich s="Pulsa **Compartir** {icon} en la barra de Safari." icon={<ShareIcon />} /></Step>
          <Step n="2"><Rich s="Baja y elige **Añadir a pantalla de inicio**." /></Step>
          <Step n="3"><Rich s="Pulsa **Añadir** y abre Pondus desde su icono." /></Step>
        </div>
      ) : canPrompt ? (
        <button className="btn primary block lg mt" onClick={async () => { deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; setCanPrompt(false); }}>
          <Download /> {t('Instalar Pondus')}
        </button>
      ) : (
        <div className="card mt">
          <Step n="1"><Rich s="Abre el menú **⋮** de Chrome." /></Step>
          <Step n="2"><Rich s="Pulsa **Instalar app** (o **Añadir a pantalla de inicio**)." /></Step>
          <Step n="3">{t('Abre Pondus desde su icono.')}</Step>
        </div>
      )}

    </div>
  );
}
