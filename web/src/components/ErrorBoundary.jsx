import { t } from '../i18n.js';
import { Component } from 'react';

/** Si algo falla al pintar la app, muestra un aviso en vez de una pantalla en negro. */
export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="login" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div className="logo" />
        <div className="title" style={{ marginBottom: 10 }}>{t('Algo ha fallado')}</div>
        <div className="muted" style={{ marginBottom: 20 }}>{t('Vuelve a abrir la app. Si se repite, pásale este mensaje al administrador:')}</div>
        <code className="small" style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: 10, maxWidth: '100%', overflowWrap: 'anywhere', marginBottom: 20 }}>
          {String(this.state.error?.message || this.state.error)}
        </code>
        <button className="btn primary" onClick={() => location.reload()}>{t('Recargar')}</button>
      </div>
    );
  }
}
