import { useEffect } from 'react';
import { LuX } from 'react-icons/lu';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'max-w-2xl',
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.lenis?.stop();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      window.lenis?.start();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : 'Dialog'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} bg-elevated text-ink border border-grid shadow-frame max-h-[90vh] flex flex-col animate-fade-in`}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-subtle">
            <div>
              {subtitle && (
                <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-0.5">
                  {subtitle}
                </p>
              )}
              {title && (
                <h2 className="font-display text-lg font-bold tracking-tight text-ink">
                  {title}
                </h2>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface rounded-control transition-colors cursor-pointer"
              >
                <LuX className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
        <div
          data-lenis-prevent
          className="p-5 overflow-y-auto min-h-0 flex-1 overscroll-contain"
        >
          {children}
        </div>
        {footer && (
          <div className="px-5 py-4 border-t border-subtle bg-surface flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
