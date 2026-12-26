import { useState, useEffect } from 'react';
import { productsAPI } from '../api';
import { useCartStore } from '../store';
import { PosterCard3D, useFlyToCart } from '../motion';
import SEOHead from '../components/SEOHead';
import { PosterSkeletonCard } from '../components/ui/Skeleton';
import CompleteYourSpace from '../components/CompleteYourSpace';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { getDefaultQuickAddVariant } from '../utils/pricing';
import toast from 'react-hot-toast';

const SUB_CATEGORIES = [
  { value: '', label: 'All Home Decor' },
  { value: 'cushion-cover', label: 'Cushion Covers' },
  { value: 'throw-pillow', label: 'Throw Pillows' },
  { value: 'wall-clock', label: 'Wall Clocks' },
  { value: 'photo-frame', label: 'Photo Frames' },
  { value: 'canvas-print', label: 'Canvas Prints' },
  { value: 'table-decor', label: 'Table Decor' },
];

export default function HomeDecor() {
  const addItem = useCartStore((s) => s.addItem);
  const flyToCart = useFlyToCart();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = activeCategory
      ? { category: activeCategory, limit: 24 }
      : { category: 'home-decor', limit: 24 };

    productsAPI
      .getAll(params)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || res.data || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCategory]);

  const handleQuickAdd = (product, sourceEl) => {
    const { size: firstSize, tier: firstTier, unitPrice } = getDefaultQuickAddVariant(product);
    addItem({
      product,
      size: firstSize,
      tier: firstTier,
      unitPrice,
      frame: 'No Frame',
      quantity: 1,
    });
    const thumb = optimizeCloudinaryUrl(
      product.images?.[0]?.urls?.thumbnail || product.images?.[0]?.url || '',
      'thumbnail'
    );
    flyToCart(sourceEl, thumb);
    toast.success(`${product.name} (${firstSize}) added to bag`);
  };

  return (
    <>
      <SEOHead
        title="Home Decor & Framed Canvas Prints Bangladesh | VYBE"
        description="Shop framed wall decor, canvas prints, photo frames & table decor in Bangladesh. Architectural aesthetic with 64-district delivery."
        canonicalPath="/home-decor"
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          <div className="p-6 sm:p-10 border-b border-grid bg-surface relative">
            <RegistrationCrosshair position="top-left" accent />
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              ARCHITECTURAL OBJECTS · HOME DECOR
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-6">
              Framed Canvases &amp; Room Objects
            </h1>

            <div className="flex flex-wrap gap-1.5">
              {SUB_CATEGORIES.map((sub) => (
                <button
                  key={sub.value || 'all'}
                  type="button"
                  onClick={() => setActiveCategory(sub.value)}
                  className={`min-h-[40px] px-3.5 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                    activeCategory === sub.value
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-canvas text-ink border-subtle hover:border-grid'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 sm:p-10">
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <PosterSkeletonCard key={i} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="p-10 border border-subtle bg-surface text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                  No items found in this sub-collection
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {products.map((p, idx) => (
                  <PosterCard3D
                    key={p._id}
                    product={p}
                    index={idx}
                    onQuickAdd={handleQuickAdd}
                  />
                ))}
              </div>
            )}

            <div className="mt-10">
              <CompleteYourSpace mode="poster" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
