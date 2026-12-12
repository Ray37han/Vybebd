export default function Tabs({ tabs = [], active, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`flex items-center gap-1 overflow-x-auto border-b border-subtle no-scrollbar ${className}`}
    >
      {tabs.map((tab) => {
        const value = typeof tab === 'string' ? tab : tab.value;
        const label = typeof tab === 'string' ? tab : tab.label;
        const count = typeof tab === 'object' ? tab.count : undefined;
        const isSelected = active === value;

        return (
          <button
            key={value}
            role="tab"
            type="button"
            aria-selected={isSelected}
            onClick={() => onChange(value)}
            className={[
              'relative min-h-[44px] px-4 py-2.5 text-xs font-mono uppercase tracking-wider whitespace-nowrap',
              'inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer',
              'focus-visible:outline-2 focus-visible:outline-vermilion focus-visible:outline-offset-[-2px]',
              isSelected
                ? 'text-ink font-semibold'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            <span>{label}</span>
            {typeof count === 'number' && (
              <span
                className={[
                  'px-1.5 py-0.5 text-[10px] rounded-control tabular-nums',
                  isSelected
                    ? 'bg-vermilion text-white'
                    : 'bg-surface text-ink-secondary',
                ].join(' ')}
              >
                {count}
              </span>
            )}
            {isSelected && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-vermilion"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
