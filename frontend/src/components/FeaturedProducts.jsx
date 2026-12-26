import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuArrowRight, LuShoppingBag } from 'react-icons/lu';
import { featuredPostersAPI, productsAPI } from '../api';
import { useCartStore } from '../store';
import { PosterCard3D, RevealText, useFlyToCart } from '../motion';
import { PosterSkeletonCard } from './ui/Skeleton';
import Modal from './ui/Modal';
import Button from './ui/Button';
import ProtectedImage from './ProtectedImage';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { getDefaultQuickAddVariant } from '../utils/pricing';
import toast from 'react-hot-toast';

export default function FeaturedProducts() {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const flyToCart = useFlyToCart();

  const [featured, setFeatured] = useState([]);
  const [fallbackProducts, setFallbackProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [featuredRes, catalogRes] = await Promise.allSettled([
          featuredPostersAPI.getAll(),
          productsAPI.getAll({ limit: 8, sort: '-sold' }),
        ]);

        if (!mounted) return;

        if (featuredRes.status === 'fulfilled') {
          const rows = Array.isArray(featuredRes.value)
            ? featuredRes.value
            : featuredRes.value?.data || [];
          setFeatured(rows);
        }

        if (catalogRes.status === 'fulfilled') {
          const rows = catalogRes.value?.products || catalogRes.value?.data || [];
          setFallbackProducts(rows);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Normalize FeaturedPoster docs (populated productId + top-level fallback fields)
  // and merge with trending catalog products.
  const displayProducts = useMemo(() => {
    const normalizedFeatured = featured
      .map((item) => {
        const linked = item?.productId && typeof item.productId === 'object' ? item.productId : null;
        const rawImage = item?.image || '';
        const images = linked?.images?.length
          ? linked.images
          : rawImage
          ? [{ url: rawImage }]
          : [];

        const id = linked?._id || (typeof item?.productId === 'string' ? item.productId : null) || item?._id;
        if (!id) return null;

        return {
          ...linked,
          _id: id,
          name: linked?.name || item?.title || 'Featured Print',
          category: (item?.category || linked?.category || 'featured').toLowerCase().replace(/\s+/g, '-'),
          basePrice: Number(item?.basePrice || linked?.basePrice || 0),
          originalPrice: Number(item?.originalPrice || linked?.originalPrice || 0),
          images,
        };
      })
      .filter(Boolean);

    const seen = new Set(normalizedFeatured.map((p) => String(p._id)));
    const extras = fallbackProducts.filter((p) => p && p._id && !seen.has(String(p._id)));
    return [...normalizedFeatured, ...extras].slice(0, 8);
  }, [featured, fallbackProducts]);

  const categories = useMemo(() => {
    const cats = Array.from(
      new Set(displayProducts.map((p) => p.category).filter(Boolean))
    ).slice(0, 6);
    return ['all', ...cats];
  }, [displayProducts]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return displayProducts;
    return displayProducts.filter((p) => p.category === activeCategory);
  }, [displayProducts, activeCategory]);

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
    toast.success(`Added ${product.name} (${firstSize})`);
  };

  if (loading) {
    return (
      <section className="bg-canvas border-b border-grid py-12 sm:py-16">
        <div className="max-w-rail mx-auto px-4 sm:px-6">
          <div className="h-8 w-48 bg-muted-bg mb-8 animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <PosterSkeletonCard key={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (displayProducts.length === 0) return null;

  return (
    <section className="bg-canvas border-b border-grid">
      <div className="max-w-rail mx-auto border-x border-subtle">
        {/* Header & Sliding Category Rail */}
        <div className="p-6 sm:p-10 border-b border-subtle flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              CURATED · TRENDING DROPS
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-ink">
              <RevealText>Most Collected Right Now</RevealText>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider border rounded-control transition-colors cursor-pointer ${
                    active
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-surface text-ink-secondary border-subtle hover:border-grid hover:text-ink'
                  }`}
                >
                  {cat === 'all' ? 'All Drops' : cat.replace(/-/g, ' ')}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Col Gallery Grid */}
        <div className="p-4 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {filteredProducts.map((product, idx) => (
            <PosterCard3D
              key={product._id}
              product={product}
              index={idx}
              onQuickView={setQuickViewProduct}
              onQuickAdd={handleQuickAdd}
            />
          ))}
        </div>

        {/* Bottom CTA Strip */}
        <div className="px-6 py-5 border-t border-subtle bg-surface flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-xs uppercase tracking-wider text-ink-secondary">
            Showing {filteredProducts.length} highlighted prints from our 180+ catalog
          </p>
          <Link
            to="/products"
            className="min-h-[44px] px-5 py-2.5 bg-ink text-canvas hover:bg-vermilion font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>Enter Full Catalog</span>
            <LuArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Quick View Inspection Modal */}
      <Modal
        open={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        title={quickViewProduct?.name}
        subtitle={`ARCHIVE · ${(quickViewProduct?.category || '').toUpperCase().replace(/-/g, ' ')}`}
        maxWidth="max-w-2xl"
      >
        {quickViewProduct && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6">
            <div className="sm:col-span-5 border border-grid p-2 bg-surface">
              <div className="aspect-[3/4] overflow-hidden bg-muted-bg">
                <ProtectedImage
                  src={optimizeCloudinaryUrl(
                    quickViewProduct.images?.[0]?.urls?.large ||
                      quickViewProduct.images?.[0]?.urls?.medium ||
                      quickViewProduct.images?.[0]?.url ||
                      '',
                    'large'
                  )}
                  alt={quickViewProduct.name}
                  className="w-full h-full object-cover"
                  showWatermark={false}
                />
              </div>
            </div>

            <div className="sm:col-span-7 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-baseline gap-3 font-mono tabular-nums">
                  <span className="text-2xl font-bold text-ink">
                    ৳{Number(quickViewProduct.basePrice || 0).toLocaleString('en-BD')}
                  </span>
                  {quickViewProduct.originalPrice > quickViewProduct.basePrice && (
                    <span className="text-sm text-ink-muted line-through">
                      ৳{Number(quickViewProduct.originalPrice).toLocaleString('en-BD')}
                    </span>
                  )}
                </div>

                <p className="text-sm text-ink-secondary leading-relaxed line-clamp-4">
                  {quickViewProduct.description ||
                    'Printed on 300 GSM archival matte stock with fade-resistant pigment inks. Available in A5–A3 with optional Black, White, or Woody frames.'}
                </p>

                <div className="border-t border-subtle pt-3 space-y-1 font-mono text-xs text-ink-muted">
                  <p>PAPER: 300 GSM Archival Pigment Matte</p>
                  <p>SIZES: A5, A4, A3</p>
                  <p>DELIVERY: 64 Districts · Dhaka ৳60 / Outside ৳120</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    const id = quickViewProduct._id;
                    setQuickViewProduct(null);
                    navigate(`/products/${id}`);
                  }}
                >
                  Full Specs
                </Button>
                <Button
                  variant="primary"
                  onClick={(e) => {
                    handleQuickAdd(quickViewProduct, e.currentTarget);
                    setQuickViewProduct(null);
                  }}
                >
                  <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Add to Bag</span>
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
