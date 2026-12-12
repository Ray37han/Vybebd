import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  LuShoppingBag,
  LuZap,
  LuStar,
  LuZoomIn,
  LuChevronDown,
  LuLayers,
  LuSun,
  LuTruck,
  LuShieldCheck,
  LuRotateCw,
  LuCheck,
} from 'react-icons/lu';
import { productsAPI, cartAPI } from '../api';
import { useAuthStore, useCartStore } from '../store';
import { useMotionSafe, useFlyToCart } from '../motion';
import SEOHead from '../components/SEOHead';
import LoadingStore from '../components/LoadingStore';
import StickyAddToCart from '../components/StickyAddToCart';
import CompleteYourSpace from '../components/CompleteYourSpace';
import WobblerExtras from '../components/WobblerExtras';
import Modal from '../components/ui/Modal';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import toast from 'react-hot-toast';
import { trackViewContent, trackAddToCart as pixelTrackAddToCart } from '../utils/metaPixel';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import { getCategoryLabel } from '../constants/categories';

const PRODUCT_UI_CONFIG = {
  poster: {
    showTierSelector: true,
    showSizeSelector: true,
    showFrameSelector: true,
    sizeRequired: true,
    sizeLabel: 'Select Print Format',
  },
  'home-decor': {
    showTierSelector: false,
    showSizeSelector: true,
    showFrameSelector: false,
    sizeRequired: true,
    sizeLabel: 'Select Option',
  },
  wobbler: {
    showTierSelector: false,
    showSizeSelector: false,
    showFrameSelector: false,
    sizeRequired: false,
    sizeLabel: null,
  },
};

const FRAME_BEZELS = [
  { id: 'No Frame', label: 'No Frame', borderStyle: 'border border-grid/20 p-0', swatch: 'transparent' },
  { id: 'Black', label: 'Black', borderStyle: 'border-[12px] border-[#111111] p-3 bg-white', swatch: '#111111' },
  { id: 'White', label: 'White', borderStyle: 'border-[12px] border-[#F0EFEA] p-3 bg-white', swatch: '#F0EFEA' },
  { id: 'Woody', label: 'Woody', borderStyle: 'border-[12px] border-[#8B5E3C] p-3 bg-[#FAF8F4]', swatch: '#8B5E3C' },
];

const ROOM_WALLS = [
  { id: 'minimal', label: 'Minimal White', bg: 'bg-[#F5F5F4] text-[#111111]' },
  { id: 'concrete', label: 'Charcoal Concrete', bg: 'bg-[#1C1C20] text-[#F5F5F2]' },
  { id: 'oak', label: 'Warm Sand', bg: 'bg-[#EBE4D8] text-[#111111]' },
];

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const addToCart = useCartStore((state) => state.addItem);
  const flyToCart = useFlyToCart();
  const { allow3D } = useMotionSafe();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState('Standard');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedFrame, setSelectedFrame] = useState('No Frame');
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [wallTheme, setWallTheme] = useState(ROOM_WALLS[0]);
  const [showBackSpec, setShowBackSpec] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [specOpen, setSpecOpen] = useState(true);

  const stageRef = useRef(null);
  const priceRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    productsAPI
      .getOne(id)
      .then((res) => {
        if (!active) return;
        const productData = res.data || res;
        setProduct(productData);
        // Default select first available size (excluding discontinued A2/A1)
        if (Array.isArray(productData.sizes) && productData.sizes.length > 0) {
          const allowed = productData.sizes.filter((s) => s.name !== 'A2' && s.name !== 'A1');
          const first = allowed[0] || productData.sizes[0];
          if (first) setSelectedSize(first.name);
        }
        trackViewContent(productData);
      })
      .catch(() => {
        toast.error('Product not found');
        navigate('/products');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  if (loading) return <LoadingStore text="Loading exhibition plate..." />;
  if (!product) return null;

  const uiConfig = PRODUCT_UI_CONFIG[product.productType] || PRODUCT_UI_CONFIG.poster;
  const isWobbler = product.productType === 'wobbler';
  const isHomeDecor = product.productType === 'home-decor' || isWobbler;

  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const premiumMarkup = { A5: 100, A4: 150, A3: 200 };

  const currentStdVariant = hasSizes
    ? product.sizes.find((s) => s.name === selectedSize && (s.tier || 'Standard') === 'Standard')
    : null;
  const currentPremVariant = hasSizes
    ? product.sizes.find((s) => s.name === selectedSize && s.tier === 'Premium')
    : null;
  const currentVariant =
    selectedTier === 'Premium'
      ? currentPremVariant ||
        (currentStdVariant
          ? {
              ...currentStdVariant,
              price: currentStdVariant.price + (premiumMarkup[selectedSize] || 100),
            }
          : null)
      : currentStdVariant;

  const currentPrice = Number(currentVariant?.price || product.basePrice || 0);
  const currentOriginalPrice = Number(
    currentVariant?.originalPrice || product.originalPrice || Math.round(currentPrice / 0.75)
  );
  const discountPct =
    currentOriginalPrice > currentPrice && currentPrice > 0
      ? Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100)
      : 0;

  const uniqueSizes = hasSizes
    ? Array.from(new Set(product.sizes.filter((s) => s.name !== 'A2' && s.name !== 'A1').map((s) => s.name)))
    : [];

  const mainImageRaw =
    product.images?.[selectedImage]?.urls?.large ||
    product.images?.[selectedImage]?.urls?.medium ||
    product.images?.[selectedImage]?.url ||
    product.images?.[0]?.urls?.large ||
    product.images?.[0]?.url ||
    '';
  const mainImageOptimized = optimizeCloudinaryUrl(mainImageRaw, 'large');

  const frameObj = FRAME_BEZELS.find((f) => f.id === selectedFrame) || FRAME_BEZELS[0];

  const handleStageMove = (e) => {
    if (!allow3D || !stageRef.current || showBackSpec) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    stageRef.current.style.setProperty('--pd-rx', `${(-y * 9).toFixed(2)}deg`);
    stageRef.current.style.setProperty('--pd-ry', `${(x * 9).toFixed(2)}deg`);
  };

  const handleStageLeave = () => {
    if (!stageRef.current) return;
    stageRef.current.style.setProperty('--pd-rx', '0deg');
    stageRef.current.style.setProperty('--pd-ry', '0deg');
  };

  const handleAddToCart = async (sourceEl) => {
    if (uiConfig.sizeRequired && !selectedSize) {
      toast.error('Please select a size');
      return;
    }

    addToCart({
      product,
      quantity,
      size: selectedSize || 'Standard',
      tier: selectedTier,
      frame: selectedFrame || 'No Frame',
      _id: Date.now().toString(),
    });

    pixelTrackAddToCart(product, quantity, currentPrice);
    flyToCart(sourceEl, optimizeCloudinaryUrl(mainImageRaw, 'thumbnail'));
    toast.success(`${product.name} added to bag`);

    if (isAuthenticated) {
      cartAPI
        .add({
          productId: product._id,
          quantity,
          size: selectedSize || 'Standard',
          tier: selectedTier,
          frame: selectedFrame || 'No Frame',
        })
        .catch(() => {});
    }
  };

  const handleBuyNow = () => {
    if (uiConfig.sizeRequired && !selectedSize) {
      toast.error('Please select a size first');
      return;
    }

    const productLabel = isWobbler
      ? product.name
      : selectedTier && selectedTier !== 'Standard'
      ? `${product.name} – ${selectedSize} (${selectedTier})`
      : `${product.name} – ${selectedSize}`;

    const qs = new URLSearchParams({
      productId: product._id,
      name: productLabel,
      price: String(currentPrice),
      qty: String(quantity),
      size: selectedSize || 'Standard',
      frame: selectedFrame || 'No Frame',
    });

    if (mainImageRaw) qs.set('image', mainImageRaw);
    navigate(`/quick-checkout?${qs.toString()}`);
  };

  // SEO + Rich JSON-LD
  const seoTitle = isWobbler
    ? `${product.name} | Solar Wobbler Bangladesh | VYBE`
    : `${product.name} — Framed Wall Art Poster in Bangladesh | VYBE`;
  const seoDesc = isWobbler
    ? `Buy ${product.name} in Bangladesh. Solar-powered kinetic wobbler — zero batteries. Fast 64-district delivery at vybebd.store.`
    : `Buy ${product.name} 300 GSM archival poster in Bangladesh. ${(product.description || '').slice(0, 130)} Nationwide COD, bKash & Nagad.`;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || seoDesc,
    image: product.images?.map((img) => img.urls?.large || img.urls?.medium || img.url).filter(Boolean),
    sku: product._id,
    brand: { '@type': 'Brand', name: 'VYBE' },
    offers: {
      '@type': 'Offer',
      url: `https://vybebd.store/products/${product._id}`,
      priceCurrency: 'BDT',
      price: currentPrice || product.basePrice,
      itemCondition: 'https://schema.org/NewCondition',
      availability:
        (product.stock ?? 1) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'BD' },
      },
      seller: { '@type': 'Organization', name: 'VYBE' },
    },
    ...(product.rating?.count > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: product.rating.average,
            reviewCount: product.rating.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://vybebd.store' },
      {
        '@type': 'ListItem',
        position: 2,
        name: getCategoryLabel(product.category),
        item: `https://vybebd.store/products${product.category ? `?category=${product.category}` : ''}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `https://vybebd.store/products/${product._id}`,
      },
    ],
  };

  return (
    <>
      <SEOHead
        title={seoTitle}
        description={seoDesc}
        canonicalPath={`/products/${product._id}`}
        ogType="product"
        ogImage={mainImageRaw}
        jsonLd={[productSchema, breadcrumbSchema]}
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          {/* Breadcrumb Bar */}
          <nav
            aria-label="Breadcrumb"
            className="px-4 sm:px-8 py-3 border-b border-subtle bg-surface font-mono text-[11px] uppercase tracking-wider text-ink-muted flex flex-wrap items-center gap-2"
          >
            <Link to="/" className="hover:text-ink">
              Home
            </Link>
            <span>/</span>
            <Link
              to={`/products${product.category ? `?category=${product.category}` : ''}`}
              className="hover:text-ink"
            >
              {getCategoryLabel(product.category)}
            </Link>
            <span>/</span>
            <span className="text-ink truncate max-w-[240px]">{product.name}</span>
          </nav>

          {/* 60 / 40 Exhibition Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT 60%: 3D Interactive Frame & Room Wall Stage */}
            <div className={`lg:col-span-7 p-4 sm:p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-subtle flex flex-col justify-between gap-6 transition-colors duration-300 ${wallTheme.bg} relative`}>
              <RegistrationCrosshair position="top-left" accent />

              {/* Top Stage Controls: Wall Backdrop + Paper Spec Flip */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-70 mr-1">
                    Wall:
                  </span>
                  {ROOM_WALLS.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWallTheme(w)}
                      className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider border cursor-pointer transition-colors ${
                        wallTheme.id === w.id
                          ? 'border-vermilion bg-vermilion text-white'
                          : 'border-current/25 hover:border-current'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBackSpec((s) => !s)}
                    className="min-h-[36px] px-3 border border-current/30 hover:border-current font-mono text-[11px] uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LuRotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showBackSpec ? 'View Artwork' : 'Flip Specs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsZoomed(true)}
                    aria-label="Zoom artwork"
                    className="min-h-[36px] min-w-[36px] border border-current/30 hover:border-current inline-flex items-center justify-center cursor-pointer"
                  >
                    <LuZoomIn className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* 3D Tiltable Frame Stage */}
              <div
                ref={stageRef}
                onPointerMove={handleStageMove}
                onPointerLeave={handleStageLeave}
                style={{ '--pd-rx': '0deg', '--pd-ry': '0deg' }}
                className="py-4 flex items-center justify-center perspective-1400"
              >
                <div
                  className="relative w-full max-w-[440px] aspect-[3/4] preserve-3d transition-transform duration-300 ease-expo-out will-change-transform"
                  style={{
                    transform: showBackSpec
                      ? 'rotateY(180deg)'
                      : allow3D
                      ? 'rotateX(var(--pd-rx)) rotateY(var(--pd-ry))'
                      : 'none',
                  }}
                >
                  {/* Front: Framed Artwork */}
                  <div
                    onClick={() => setIsZoomed(true)}
                    className={`absolute inset-0 backface-hidden shadow-frame cursor-zoom-in transition-all duration-200 ${frameObj.borderStyle}`}
                  >
                    <div className="relative w-full h-full overflow-hidden bg-muted-bg">
                      <img
                        src={mainImageOptimized}
                        alt={`${product.name} — Framed Wall Art Poster in Bangladesh | VYBE`}
                        fetchpriority="high"
                        loading="eager"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Back: Paper & Print Material Engineering Card */}
                  <div
                    className="absolute inset-0 backface-hidden bg-canvas text-ink border border-grid p-8 flex flex-col justify-between shadow-frame"
                    style={{ transform: 'rotateY(180deg)' }}
                  >
                    <div>
                      <p className="font-mono text-xs uppercase tracking-widest text-vermilion mb-2">
                        MATERIAL SPECIFICATION SHEET
                      </p>
                      <h2 className="font-display text-2xl font-bold mb-4">
                        300 GSM Archival Pigment Matte
                      </h2>
                      <ul className="space-y-3 text-sm text-ink-secondary font-mono">
                        <li>STOCK: 300 GSM Acid-Free Matte Paper</li>
                        <li>INK: UV-Stable Archival Pigment</li>
                        <li>GLARE: Anti-Reflective Satin Finish</li>
                        <li>FRAME: {selectedFrame} Bezel Option</li>
                        <li>PACKAGING: Rigid Protective Tube &amp; Board</li>
                      </ul>
                    </div>
                    <p className="font-mono text-xs text-ink-muted border-t border-subtle pt-4">
                      SKU: {product._id} · VYBE BANGLADESH
                    </p>
                  </div>
                </div>
              </div>

              {/* Thumbnail Strip */}
              {product.images?.length > 1 && (
                <div className="flex items-center justify-center gap-2 overflow-x-auto pt-2">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedImage(idx);
                        setShowBackSpec(false);
                      }}
                      aria-label={`View image ${idx + 1}`}
                      className={`w-16 h-20 border overflow-hidden cursor-pointer transition-all ${
                        selectedImage === idx
                          ? 'border-vermilion ring-2 ring-vermilion'
                          : 'border-current/25 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={optimizeCloudinaryUrl(img.urls?.thumbnail || img.url, 'thumbnail')}
                        alt={`${product.name} view ${idx + 1}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT 40%: Architectural Specification & Purchase Column */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col gap-6 bg-canvas">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
                    {isWobbler
                      ? 'SOLAR KINETIC SERIES'
                      : `${getCategoryLabel(product.category).toUpperCase()} · ARCHIVAL PRINT`}
                  </span>
                  {discountPct > 0 && (
                    <span className="bg-vermilion text-white font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-control tabular-nums">
                      -{discountPct}% OFF
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink mb-3">
                  {product.name}
                </h1>

                {/* Rating & Stock Telemetry */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-ink-muted">
                  <span className="inline-flex items-center gap-1 text-ink">
                    <LuStar className="w-3.5 h-3.5 text-vermilion fill-current" aria-hidden="true" />
                    <span className="tabular-nums font-semibold">
                      {(product.rating?.average || 4.9).toFixed(1)}
                    </span>
                    <span>({product.rating?.count || 0} reviews)</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-status-success">
                    <span className="w-2 h-2 bg-status-success inline-block" aria-hidden="true" />
                    {(product.stock ?? 1) > 0 ? 'IN STOCK · SHIPS 48H' : 'OUT OF STOCK'}
                  </span>
                </div>
              </div>

              {/* Price Display */}
              <div ref={priceRef} className="py-4 border-y border-subtle flex items-baseline gap-3 font-mono tabular-nums">
                <span className="text-3xl font-bold text-ink">
                  ৳{currentPrice.toLocaleString('en-BD')}
                </span>
                {currentOriginalPrice > currentPrice && (
                  <span className="text-base text-ink-muted line-through">
                    ৳{currentOriginalPrice.toLocaleString('en-BD')}
                  </span>
                )}
                {selectedSize && uiConfig.showSizeSelector && (
                  <span className="ml-auto text-xs uppercase tracking-wider text-ink-muted">
                    {selectedSize} · {selectedTier}
                  </span>
                )}
              </div>

              {/* Tier Selector (Standard vs Premium) */}
              {uiConfig.showTierSelector && (
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-2">
                    Paper &amp; Finish Tier
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {['Standard', 'Premium'].map((tier) => {
                      const active = selectedTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setSelectedTier(tier)}
                          className={`p-3 text-left border rounded-control cursor-pointer transition-colors ${
                            active
                              ? 'border-grid bg-ink text-canvas'
                              : 'border-subtle bg-surface text-ink hover:border-grid'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                              {tier}
                            </span>
                            {active && <LuCheck className="w-3.5 h-3.5 text-vermilion" aria-hidden="true" />}
                          </div>
                          <p className={`text-[11px] ${active ? 'text-canvas/75' : 'text-ink-muted'}`}>
                            {tier === 'Premium'
                              ? 'Heavy archival mount + lamination'
                              : '300 GSM matte pigment print'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              {uiConfig.showSizeSelector && uniqueSizes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                      {uiConfig.sizeLabel}
                    </p>
                    <span className="font-mono text-[11px] text-vermilion">
                      {selectedSize || 'Required'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {uniqueSizes.map((sz) => {
                      const std = product.sizes.find(
                        (s) => s.name === sz && (s.tier || 'Standard') === 'Standard'
                      );
                      const prem = product.sizes.find((s) => s.name === sz && s.tier === 'Premium');
                      const price =
                        selectedTier === 'Premium'
                          ? prem?.price || (std ? std.price + (premiumMarkup[sz] || 100) : 0)
                          : std?.price || 0;
                      const active = selectedSize === sz;

                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSelectedSize(sz)}
                          className={`min-h-[52px] p-2.5 border text-left rounded-control cursor-pointer transition-colors ${
                            active
                              ? 'bg-vermilion text-white border-vermilion'
                              : 'bg-canvas text-ink border-subtle hover:border-grid'
                          }`}
                        >
                          <span className="block font-mono text-xs font-bold">{sz}</span>
                          <span
                            className={`block font-mono text-[11px] tabular-nums ${
                              active ? 'text-white/90' : 'text-ink-muted'
                            }`}
                          >
                            ৳{price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live Frame Bezel Switcher */}
              {uiConfig.showFrameSelector && (
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mb-2">
                    Frame Bezel ({selectedFrame})
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {FRAME_BEZELS.map((frame) => {
                      const active = selectedFrame === frame.id;
                      return (
                        <button
                          key={frame.id}
                          type="button"
                          onClick={() => setSelectedFrame(frame.id)}
                          className={`min-h-[44px] px-2 py-2 border font-mono text-[11px] inline-flex items-center justify-center gap-1.5 rounded-control cursor-pointer transition-colors ${
                            active
                              ? 'border-grid bg-ink text-canvas'
                              : 'border-subtle bg-surface text-ink hover:border-grid'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 border border-grid/40 shrink-0"
                            style={{ backgroundColor: frame.swatch }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{frame.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quantity + Dual Conversion CTAs */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-grid h-12 bg-canvas">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-11 h-full font-mono text-base hover:bg-surface cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      aria-label="Increase quantity"
                      className="w-11 h-full font-mono text-base hover:bg-surface cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={handleBuyNow}
                    className="flex-1 h-12"
                  >
                    <LuZap className="w-4 h-4" aria-hidden="true" />
                    <span>Order Now — Quick Checkout</span>
                  </Button>
                </div>

                <Button
                  variant="secondary"
                  size="lg"
                  onClick={(e) => handleAddToCart(e.currentTarget)}
                  className="w-full h-12"
                >
                  <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Add to Bag · ৳{(currentPrice * quantity).toLocaleString('en-BD')}</span>
                </Button>
              </div>

              {/* Fulfillment Micro-Ledger */}
              <div className="border border-subtle bg-surface p-4 space-y-2 text-xs font-mono text-ink-secondary">
                <p className="flex items-center gap-2">
                  <LuTruck className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                  <span>Dhaka ৳100 · Outside Dhaka ৳140 (Pathao / Steadfast / RedX)</span>
                </p>
                <p className="flex items-center gap-2">
                  <LuShieldCheck className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                  <span>Cash on Delivery, bKash &amp; Nagad supported</span>
                </p>
                <p className="flex items-center gap-2">
                  {isWobbler ? (
                    <LuSun className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                  ) : (
                    <LuLayers className="w-4 h-4 text-vermilion shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isWobbler
                      ? 'Light-powered kinetic motion · Zero batteries'
                      : 'Archival 300 GSM matte stock · Fade-resistant pigment'}
                  </span>
                </p>
              </div>

              {/* Collapsible Description & Specs */}
              <div className="border-t border-subtle pt-4">
                <button
                  type="button"
                  onClick={() => setSpecOpen((s) => !s)}
                  aria-expanded={specOpen}
                  className="w-full flex items-center justify-between py-2 font-mono text-xs uppercase tracking-wider font-semibold text-ink cursor-pointer"
                >
                  <span>Description &amp; Specifications</span>
                  <LuChevronDown
                    className={`w-4 h-4 transition-transform ${specOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {specOpen && (
                  <p className="pt-2 text-sm text-ink-secondary leading-relaxed">
                    {product.description ||
                      'Museum-grade print produced at VYBE Bangladesh studio with protective rigid packaging.'}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Context-aware extras */}
          {isWobbler && (
            <div className="p-6 sm:p-10 border-t border-subtle">
              <WobblerExtras darkMode={false} />
            </div>
          )}

          <div className="p-6 sm:p-10 border-t border-subtle">
            <CompleteYourSpace
              mode={isWobbler ? 'wobbler' : 'poster'}
              currentCategory={product.category}
            />
          </div>
        </div>
      </div>

      {/* Lightbox Zoom Modal */}
      <Modal
        open={isZoomed}
        onClose={() => setIsZoomed(false)}
        title={product.name}
        subtitle="HIGH-RESOLUTION INSPECTION"
        maxWidth="max-w-4xl"
      >
        <div className="bg-surface border border-subtle p-2 flex justify-center">
          <img
            src={optimizeCloudinaryUrl(mainImageRaw, 'full')}
            alt={product.name}
            className="max-h-[75vh] w-auto object-contain"
          />
        </div>
      </Modal>

      <StickyAddToCart
        product={product}
        selectedSize={selectedSize}
        currentPrice={currentPrice}
        onAddToCart={() => handleAddToCart(null)}
        disabled={uiConfig.sizeRequired && !selectedSize}
        needsSize={uiConfig.sizeRequired}
        targetRef={priceRef}
      />
    </>
  );
}
