export default function RegistrationCrosshair({
  position = 'top-left',
  className = '',
  accent = false,
}) {
  const posMap = {
    'top-left': 'top-0 left-0 -translate-x-1/2 -translate-y-1/2',
    'top-right': 'top-0 right-0 translate-x-1/2 -translate-y-1/2',
    'bottom-left': 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2',
    'bottom-right': 'bottom-0 right-0 translate-x-1/2 translate-y-1/2',
  };

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none absolute font-mono text-xs leading-none ${
        accent ? 'text-vermilion' : 'text-ink-muted'
      } ${posMap[position] || posMap['top-left']} ${className}`}
    >
      +
    </span>
  );
}
