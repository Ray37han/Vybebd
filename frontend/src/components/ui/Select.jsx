import { forwardRef, useId } from 'react';
import { LuChevronDown } from 'react-icons/lu';

const Select = forwardRef(function Select(
  {
    label,
    id,
    error,
    hint,
    required = false,
    className = '',
    wrapperClassName = '',
    children,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-mono uppercase tracking-wider text-ink-secondary flex items-center gap-1"
        >
          <span>{label}</span>
          {required && <span className="text-vermilion" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className={[
            'w-full min-h-[44px] pl-3.5 pr-10 py-2.5 text-base md:text-sm rounded-control appearance-none cursor-pointer',
            'bg-canvas text-ink border transition-colors duration-150',
            error
              ? 'border-status-danger'
              : 'border-subtle hover:border-grid focus:border-ink focus-visible:outline-vermilion',
            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...props}
        >
          {children}
        </select>
        <LuChevronDown
          className="w-4 h-4 text-ink-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-status-danger font-medium">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
});

export default Select;
