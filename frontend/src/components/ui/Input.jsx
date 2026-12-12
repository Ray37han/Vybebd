import { forwardRef, useId } from 'react';

const Input = forwardRef(function Input(
  {
    label,
    id,
    error,
    hint,
    required = false,
    className = '',
    wrapperClassName = '',
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-mono uppercase tracking-wider text-ink-secondary flex items-center gap-1"
        >
          <span>{label}</span>
          {required && <span className="text-vermilion" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={[
          'w-full min-h-[44px] px-3.5 py-2.5 text-base md:text-sm rounded-control',
          'bg-canvas text-ink placeholder:text-ink-muted',
          'border transition-colors duration-150',
          error
            ? 'border-status-danger focus-visible:outline-status-danger'
            : 'border-subtle hover:border-grid focus:border-ink focus-visible:outline-vermilion',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-status-danger font-medium">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
});

export default Input;
