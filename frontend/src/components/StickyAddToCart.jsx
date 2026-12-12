import { useState, useEffect } from 'react';
import { LuShoppingBag } from 'react-icons/lu';

export default function StickyAddToCart({
  product,
  selectedSize,
  currentPrice,
  onAddToCart,
  disabled,
  needsSize = true,
  targetRef,
}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!targetRef?.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(!entry.isIntersecting),
      { rootMargin: '-80px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(targetRef.current);
    return () => observer.disconnect();
  }, [targetRef]);

  if (!isVisible) return null;

  return (
    <div
      className="md:hidden fixed bottom-16 left-0 right-0 z-40 bg-canvas border-t border-grid shadow-frame px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-semibold text-ink truncate">{product?.name}</p>
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className="font-bold text-vermilion">
            ৳{Number(currentPrice || 0).toLocaleString('en-BD')}
          </span>
          {selectedSize && <span className="text-ink-muted">· {selectedSize}</span>}
        </div>
      </div>

      <button
        type="button"
        onClick={onAddToCart}
        disabled={disabled}
        className="min-h-[44px] px-4 bg-vermilion text-white hover:bg-vermilion-hover disabled:opacity-45 font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 rounded-control cursor-pointer shrink-0"
      >
        <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
        <span>{disabled && needsSize ? 'Pick Size' : 'Add to Bag'}</span>
      </button>
    </div>
  );
}
