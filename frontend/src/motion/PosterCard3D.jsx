import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { LuEye, LuShoppingBag, LuArrowUpRight } from 'react-icons/lu';
import ProtectedImage from '../components/ProtectedImage';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { useMotionSafe } from './motionTokens';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';

function cleanProductName(name) {
  if (!name) return '';
  return String(name)
    .replace(/\s*\|\|\s*#\d+/g, '')
    .replace(/\s*#\d+$/g, '')
    .replace(/\s*\(\d+\)$/g, '')
    .trim();
}

/**
 * 3D Perspective Tilt Poster Card (60fps GPU-only via CSS custom properties)
 */
export default function PosterCard3D({
  product,
  index,
  onQuickView,
  onQuickAdd,
  className = '',
}) {
  const cardRef = useRef(null);
  const { allow3D } = useMotionSafe();

  if (!product) return null;

  const displayName = cleanProductName(product.name);
  const rawImg =
    product.images?.[0]?.urls?.medium ||
    product.images?.[0]?.urls?.thumbnail ||
    product.images?.[0]?.url ||
    '';
  const optimizedImg = optimizeCloudinaryUrl(rawImg, 'medium');

  const basePrice = Number(product.basePrice || product.sizes?.[0]?.price || 0);
  const originalPrice = Number(product.originalPrice || product.sizes?.[0]?.originalPrice || 0);
  const hasDiscount = originalPrice > basePrice && basePrice > 0;
  const discountPct = hasDiscount
    ? Math.round(((originalPrice - basePrice) / originalPrice) * 100)
    : product.discount || 0;

  const handlePointerMove = (e) => {
    if (!allow3D || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    cardRef.current.style.setProperty('--card-rx', `${(-y * 8).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--card-ry', `${(x * 8).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--sheen-x', `${((0.5 - x) * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--sheen-y', `${((0.5 - y) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty('--card-rx', '0deg');
    cardRef.current.style.setProperty('--card-ry', '0deg');
  };

  const plateNo = typeof index === 'number' ? `NO.${String(index + 1).padStart(3, '0')}` : null;

  return (
    <article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        '--card-rx': '0deg',
        '--card-ry': '0deg',
        '--sheen-x': '50%',
        '--sheen-y': '50%',
      }}
      className={`group relative bg-canvas border border-subtle hover:border-grid transition-colors duration-200 flex flex-col ${className}`}
    >
      <RegistrationCrosshair position="top-left" className="opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* 3D Framed Poster Canvas */}
      <div className="relative p-3 pb-2 bg-surface/60 perspective-900 overflow-hidden">
        <Link
          to={`/products/${product._id}`}
          aria-label={`View ${product.name}`}
          className="block relative aspect-[3/4] w-full overflow-hidden border border-grid/20 bg-muted-bg preserve-3d transition-transform duration-200 ease-expo-out will-change-transform"
          style={
            allow3D
              ? {
                  transform: 'rotateX(var(--card-rx)) rotateY(var(--card-ry)) translateZ(0)',
                }
              : undefined
          }
        >
          <div className="absolute inset-0">
            <ProtectedImage
              src={optimizedImg}
              alt={`${displayName} — Framed Wall Art Poster in Bangladesh | VYBE`}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 ease-expo-out group-hover:scale-[1.03]"
              showWatermark={false}
            />
          </div>

          {/* Anti-glare acrylic specular sheen (desktop hover) */}
          {allow3D && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
              style={{
                background:
                  'radial-gradient(circle 220px at var(--sheen-x) var(--sheen-y), rgba(255,255,255,0.22), transparent 65%)',
              }}
            />
          )}

          {/* Top Status Rail */}
          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
            {discountPct > 0 ? (
              <span className="bg-vermilion text-white font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-control tabular-nums">
                -{discountPct}%
              </span>
            ) : product.newArrival ? (
              <span className="bg-ink text-canvas font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-control">
                New Drop
              </span>
            ) : (
              <span />
            )}

            {plateNo && (
              <span className="bg-canvas/90 text-ink font-mono text-[10px] px-1.5 py-0.5 border border-subtle tabular-nums">
                {plateNo}
              </span>
            )}
          </div>
        </Link>

        {/* Quick-Action Architectural Rail (slides up via transform, zero CLS) */}
        {(onQuickView || onQuickAdd) && (
          <div className="hidden md:flex items-center gap-1.5 absolute left-3 right-3 bottom-2 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-200 ease-expo-out z-10">
            {onQuickView && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onQuickView(product);
                }}
                aria-label={`Quick view ${product.name}`}
                className="flex-1 min-h-[40px] bg-canvas/95 text-ink border border-grid hover:bg-ink hover:text-canvas font-mono text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <LuEye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Inspect</span>
              </button>
            )}
            {onQuickAdd && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onQuickAdd(product, e.currentTarget);
                }}
                aria-label={`Quick add ${product.name} to bag`}
                className="flex-1 min-h-[40px] bg-vermilion text-white border border-vermilion hover:bg-vermilion-hover font-mono text-[11px] uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <LuShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Metadata Ledger */}
      <div className="p-3 pt-2.5 flex-1 flex flex-col justify-between gap-2 border-t border-subtle bg-canvas">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted truncate">
            {(product.category || 'print').replace(/-/g, ' ')}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            300 GSM
          </span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="font-display text-sm md:text-base font-semibold text-ink leading-snug line-clamp-2 hover:text-vermilion transition-colors flex items-start justify-between gap-2"
        >
          <span>{displayName}</span>
          <LuArrowUpRight className="w-4 h-4 shrink-0 text-ink-muted group-hover:text-vermilion transition-colors mt-0.5" aria-hidden="true" />
        </Link>

        <div className="flex items-baseline justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className="text-sm md:text-base font-semibold text-ink">
              ৳{basePrice.toLocaleString('en-BD')}
            </span>
            {hasDiscount && (
              <span className="text-xs text-ink-muted line-through">
                ৳{originalPrice.toLocaleString('en-BD')}
              </span>
            )}
          </div>

          {onQuickAdd && (
            <button
              type="button"
              onClick={(e) => onQuickAdd(product, e.currentTarget)}
              aria-label={`Add ${product.name} to bag`}
              className="md:hidden min-w-[44px] min-h-[44px] -mr-2 -mb-2 inline-flex items-center justify-center text-ink hover:text-vermilion cursor-pointer"
            >
              <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
