import { useState, useEffect, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuSun, LuZap, LuShoppingBag, LuChevronDown, LuArrowRight, LuBox, LuImage } from 'react-icons/lu';
import { productsAPI } from '../api';
import { useCartStore } from '../store';
import { PosterCard3D, useFlyToCart } from '../motion';
import SEOHead from '../components/SEOHead';
import { PosterSkeletonCard } from '../components/ui/Skeleton';
import CompleteYourSpace from '../components/CompleteYourSpace';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import toast from 'react-hot-toast';

import solarWobblerMonkeyImg from '../components/images/SOLAR_WOBBLER_MONKEY.webp';
import solarWobblerBearImg from '../components/images/SOLAR_WOBBLER_BEAR.webp';

const SolarWobbler3D = lazy(() => import('../components/SolarWobbler3D'));

const HERO_EDITIONS = [
  { id: 'monkey', name: 'Monkey Edition', code: 'SW-01', image: solarWobblerMonkeyImg },
  { id: 'bear', name: 'Sunny Bear Edition', code: 'SW-02', image: solarWobblerBearImg },
];

const FAQ_ITEMS = [
  {
    q: 'How does the Solar Wobbler work without batteries?',
    a: 'A miniature photovoltaic cell captures ambient window sunlight or indoor lamp light to power a silent magnetic actuator.',
  },
  {
    q: 'Does it work indoors on a study desk?',
    a: 'Yes — place it near a window or under a standard LED study lamp. Speed adjusts naturally to brightness.',
  },
  {
    q: 'How is it delivered across Bangladesh?',
    a: 'We ship to all 64 districts in shock-cushioned packaging. Dhaka delivery is ৳100 and outside Dhaka is ৳140.',
  },
];

const WOBBLER_FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_ITEMS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function SolarWobbler() {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const flyToCart = useFlyToCart();

  const [activeModel, setActiveModel] = useState(0);
  const [lightLevel, setLightLevel] = useState(75);
  const [viewMode, setViewMode] = useState('3d');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      productsAPI.getAll({ category: 'solar-wobbler', limit: 20 }),
      productsAPI.getAll({ category: 'wobbler', limit: 20 }),
    ])
      .then(([r1, r2]) => {
        if (!active) return;
        const a = r1.status === 'fulfilled' ? r1.value?.products || r1.value?.data || [] : [];
        const b = r2.status === 'fulfilled' ? r2.value?.products || r2.value?.data || [] : [];
        const merged = [...a];
        const seen = new Set(a.map((p) => p._id));
        b.forEach((p) => {
          if (p?._id && !seen.has(p._id)) merged.push(p);
        });
        setProducts(merged);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const wobbleSpeed = (6.2 - (lightLevel / 100) * 4.2).toFixed(2) + 's';
  const currentEdition = HERO_EDITIONS[activeModel];

  const handleQuickAdd = (product, sourceEl) => {
    addItem({
      product,
      size: 'Standard',
      tier: 'Standard',
      frame: 'No Frame',
      quantity: 1,
    });
    const thumb = optimizeCloudinaryUrl(
      product.images?.[0]?.urls?.thumbnail || product.images?.[0]?.url || '',
      'thumbnail'
    );
    flyToCart(sourceEl, thumb);
    toast.success(`${product.name} added to bag`);
  };

  return (
    <>
      <SEOHead
        title="Solar Wobbler Bangladesh — Zero-Battery Kinetic Desk Art | VYBE"
        description="Shop authentic Solar Wobbler kinetic desk art in Bangladesh (Monkey & Sunny Bear Editions). 100% light-powered, silent motion, 64-district delivery."
        canonicalPath="/solar-wobbler"
        jsonLd={[WOBBLER_FAQ_SCHEMA]}
      />

      <div className="min-h-screen bg-canvas text-ink border-b border-grid">
        <div className="max-w-rail mx-auto border-x border-subtle">
          {/* Hero Split Stage */}
          <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-grid">
            <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 border-b lg:border-b-0 lg:border-r border-subtle flex flex-col justify-between gap-6 relative">
              <RegistrationCrosshair position="top-left" accent />

              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold mb-3 flex items-center gap-1.5">
                  <LuSun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>100% LIGHT-POWERED · ZERO BATTERIES</span>
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[0.98] text-ink mb-4">
                  Solar Wobbler.
                  <span className="block text-vermilion mt-1">Perpetual Kinetic Calm.</span>
                </h1>
                <p className="text-base text-ink-secondary leading-relaxed max-w-lg">
                  Authentic Monkey &amp; Sunny Bear kinetic desk companions powered solely by window
                  sunlight or desk lamps. Silent motion, weighted base, zero charging.
                </p>
              </div>

              {/* Light Simulator */}
              <div className="p-4 border border-subtle bg-surface space-y-2.5">
                <div className="flex justify-between font-mono text-xs">
                  <label htmlFor="sw-lux-slider" className="uppercase tracking-wider">
                    Light Intensity
                  </label>
                  <span className="text-vermilion font-semibold tabular-nums">
                    {lightLevel}% · {wobbleSpeed}
                  </span>
                </div>
                <input
                  id="sw-lux-slider"
                  type="range"
                  min="20"
                  max="100"
                  value={lightLevel}
                  onChange={(e) => setLightLevel(Number(e.target.value))}
                  className="w-full accent-[#E10600] cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {HERO_EDITIONS.map((ed, idx) => (
                  <button
                    key={ed.id}
                    type="button"
                    onClick={() => setActiveModel(idx)}
                    className={`min-h-[44px] px-4 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                      activeModel === idx
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-surface text-ink border-subtle hover:border-grid'
                    }`}
                  >
                    {ed.code} · {ed.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="#models"
                  className="min-h-[48px] px-6 py-3 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 rounded-control"
                >
                  <span>Shop Editions</span>
                  <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                {products[0] && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/quick-checkout?productId=${products[0]._id}&name=${encodeURIComponent(
                          products[0].name
                        )}&price=${products[0].basePrice}&qty=1`
                      )
                    }
                    className="min-h-[48px] px-6 py-3 border border-grid hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <LuZap className="w-4 h-4" aria-hidden="true" />
                    <span>Order Direct</span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 p-6 sm:p-10 bg-surface flex flex-col justify-between gap-4 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: lightLevel / 120,
                  background:
                    'radial-gradient(circle at 75% 20%, rgba(255,214,128,0.22), transparent 65%)',
                }}
              />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                  {currentEdition.code} · INTERACTIVE SHOWCASE
                </span>
                <div className="inline-flex border border-grid bg-canvas">
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`min-h-[36px] px-3 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === '3d' ? 'bg-ink text-canvas font-semibold' : 'text-ink-secondary'
                    }`}
                  >
                    <LuBox className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>3D Model</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('photo')}
                    className={`min-h-[36px] px-3 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'photo' ? 'bg-ink text-canvas font-semibold' : 'text-ink-secondary'
                    }`}
                  >
                    <LuImage className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Photo</span>
                  </button>
                </div>
              </div>

              <div className="relative z-10 w-full max-w-[400px] mx-auto aspect-[4/5] bg-canvas border border-grid p-3 shadow-frame flex flex-col">
                <div className="relative flex-1 w-full overflow-hidden border border-subtle bg-muted-bg">
                  {viewMode === '3d' ? (
                    <Suspense
                      fallback={
                        <img
                          src={currentEdition.image}
                          alt={`${currentEdition.name} Solar Wobbler — VYBE Bangladesh`}
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      }
                    >
                      <SolarWobbler3D
                        edition={currentEdition.id}
                        lightIntensity={lightLevel}
                        fallbackImage={currentEdition.image}
                        fallbackAlt={`${currentEdition.name} Solar Wobbler — VYBE Bangladesh`}
                      />
                    </Suspense>
                  ) : (
                    <img
                      src={currentEdition.image}
                      alt={`${currentEdition.name} Solar Wobbler — VYBE Bangladesh`}
                      fetchpriority="high"
                      className="absolute inset-0 w-full h-full object-cover vybe-wobble-sway"
                      style={{ '--wobble-speed': wobbleSpeed }}
                    />
                  )}
                </div>
                <div className="pt-2.5 flex justify-between font-mono text-xs uppercase shrink-0">
                  <span>{currentEdition.name}</span>
                  <span className="text-vermilion">{currentEdition.code}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Live Wobbler Catalog */}
          <section id="models" className="p-6 sm:p-10 border-b border-subtle">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
                  AVAILABLE STOCK
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  Select Your Solar Wobbler
                </h2>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <PosterSkeletonCard key={i} />
                ))}
              </div>
            ) : products.length > 0 ? (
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
            ) : (
              <div className="p-8 border border-subtle bg-surface text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-ink-muted mb-3">
                  Solar Wobbler editions restocking — browse all catalog items
                </p>
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-ink text-canvas font-mono text-xs uppercase tracking-wider"
                >
                  <LuShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>Browse Catalog</span>
                </Link>
              </div>
            )}
          </section>

          {/* FAQ + Cross Sell */}
          <section className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6">
              <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
                TECHNICAL FAQ
              </p>
              <h2 className="font-display text-2xl font-bold mb-4">How Solar Wobbler Works</h2>
              <div className="divide-y divide-subtle border-y border-subtle">
                {FAQ_ITEMS.map((item, idx) => {
                  const open = openFaq === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenFaq(open ? -1 : idx)}
                        className="w-full py-4 flex items-center justify-between text-left font-semibold text-sm cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <LuChevronDown
                          className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      {open && <p className="pb-4 text-sm text-ink-secondary">{item.a}</p>}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center">
              <div className="w-full">
                <CompleteYourSpace mode="wobbler" />
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
