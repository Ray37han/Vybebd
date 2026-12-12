import { forwardRef } from 'react';
import { LuLoader } from 'react-icons/lu';

const VARIANTS = {
  primary:
    'bg-vermilion text-white border border-vermilion hover:bg-vermilion-hover hover:border-vermilion-hover',
  secondary:
    'bg-transparent text-ink border border-grid hover:bg-ink hover:text-canvas',
  subtle:
    'bg-surface text-ink border border-subtle hover:bg-muted-bg hover:border-grid',
  ghost:
    'bg-transparent text-ink border border-transparent hover:bg-surface',
  danger:
    'bg-status-danger text-white border border-status-danger hover:opacity-90',
};

const SIZES = {
  sm: 'min-h-[44px] md:min-h-[36px] px-3.5 py-2 text-xs tracking-wide',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-6 py-3 text-sm tracking-wide',
};

const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    selected = false,
    type = 'button',
    className = '',
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      aria-pressed={selected || undefined}
      className={[
        'inline-flex items-center justify-center gap-2 font-medium rounded-control select-none',
        'transition-[background-color,color,border-color,transform,opacity] duration-150 ease-tactile',
        'active:scale-[0.975] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100',
        'focus-visible:outline-2 focus-visible:outline-vermilion focus-visible:outline-offset-2',
        'cursor-pointer whitespace-nowrap',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        selected ? 'ring-2 ring-vermilion ring-offset-2 ring-offset-canvas' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <>
          <LuLoader className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span className="opacity-90">{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
});

export default Button;
