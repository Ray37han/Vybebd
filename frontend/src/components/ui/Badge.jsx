const BADGE_VARIANTS = {
  neutral: 'bg-surface text-ink-secondary border-subtle',
  ink: 'bg-ink text-canvas border-ink',
  vermilion: 'bg-vermilion text-white border-vermilion',
  success: 'bg-status-success/10 text-status-success border-status-success/30',
  warning: 'bg-status-warning/10 text-status-warning border-status-warning/30',
  danger: 'bg-status-danger/10 text-status-danger border-status-danger/30',
  info: 'bg-status-info/10 text-status-info border-status-info/30',
};

export default function Badge({
  children,
  variant = 'neutral',
  className = '',
  mono = true,
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider border rounded-control leading-tight',
        mono ? 'font-mono tabular-nums' : 'font-sans',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  );
}
