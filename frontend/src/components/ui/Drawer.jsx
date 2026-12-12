import { useEffect } from 'react';
import { LuX } from 'react-icons/lu';

export default function Drawer({
  open,
  onClose,
  title,
  subtitle,
  side = 'right',
  widthClass = 'max-w-lg',
  children,
  footer,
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

  const sideClasses =
    side === 'left'
      ? 'mr-auto border-r border-grid'
      : 'ml-auto border-l border-grid';

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-50 flex bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : 'Panel'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${widthClass} ${sideClasses} h-full bg-elevated text-ink shadow-frame flex flex-col animate-fade-in`}
      >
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-2 inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-surface rounded-control transition-colors cursor-pointer"
          >
            <LuX className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto min-h-0 p-5 overscroll-contain"
        >
          {children}
        </div>

        {footer && (
          <div className="px-5 py-4 border-t border-subtle bg-surface">{footer}</div>
        )}
      </div>
    </div>
  );
}
