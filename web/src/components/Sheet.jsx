import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from './Icons.jsx';
import { t } from '../i18n.js';

export default function Sheet({ open, onClose, title, eyebrow, children, footer, headRight }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="sheet-grip" />
        <div className="sheet-head">
          {headRight}
          <div className="grow">
            {eyebrow && <div className="kicker ellipsis">{eyebrow}</div>}
            <div className="title ellipsis">{title}</div>
          </div>
          <button className="icon-btn plain" onClick={onClose} aria-label={t('Cerrar')}><X /></button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
