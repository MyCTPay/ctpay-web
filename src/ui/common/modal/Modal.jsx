import { useEffect } from 'react';

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="cp-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="cp-modal__backdrop" onClick={onClose} />
      <div className={`cp-modal__panel cp-modal__panel--${size}`}>
        <header className="cp-modal__header">
          <div>
            <h3 className="cp-modal__title">{title}</h3>
            {subtitle && <div className="cp-modal__sub">{subtitle}</div>}
          </div>
          <button
            type="button"
            className="cp-modal__close"
            onClick={onClose}
            aria-label="Close"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        <div className="cp-modal__body">{children}</div>
        {footer && <footer className="cp-modal__footer">{footer}</footer>}
      </div>
    </div>
  );
}
