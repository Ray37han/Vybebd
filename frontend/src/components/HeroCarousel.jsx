import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  LuArrowRight,
  LuChevronLeft,
  LuChevronRight,
  LuPause,
  LuPlay,
  LuSun,
  LuSparkles,
} from 'react-icons/lu';
import api from '../api';
import { useParallaxStage, useMotionSafe } from '../motion';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import RegistrationCrosshair from './ui/RegistrationCrosshair';

import heroSwissGalleryImg from './images/hero-swiss-gallery.webp';
import roomAnimeImg from './images/room-anime.webp';
import movies2Img from './images/MOVIES 2.webp';
import solarWobblerMonkeyImg from './images/SOLAR_WOBBLER_MONKEY.webp';
import solarWobblerBearImg from './images/SOLAR_WOBBLER_BEAR.webp';

const WOBBLER_MODELS = [
  { id: 'monkey', name: 'Monkey Edition', code: 'SW-01', image: solarWobblerMonkeyImg },
  { id: 'bear', name: 'Sunny Bear', code: 'SW-02', image: solarWobblerBearImg },
];

const CURATED_SLIDES = [
  {
    id: 'general-flagship',
    slideType: 'general',
    plate: 'EXHIBITION · 01',
    eyebrow: '300 GSM ARCHIVAL MATTE · 64 DISTRICTS DELIVERY',
    title: 'Museum-Grade Wall Art.',
    highlight: 'Delivered Across Bangladesh.',
    subtitle:
      'Transform blank walls into curated architectural galleries. Framed & unframed Anime, Football, Formula 1, Cinema, and Custom Studio prints — Cash on Delivery & bKash nationwide.',
    cta: 'Shop All Posters',
    ctaLink: '/products',
    secondaryCta: 'Design Custom Poster',
    secondaryCtaLink: '/customize',
    image: heroSwissGalleryImg,
    frameTitle: 'VYBE Archival Wall Gallery',
    frameSpec: 'A5–A3 · Matte Black, White & Oak Frames',
    priceTag: 'From ৳149 · Bundle Save',
  },
  {
    id: 'anime',
    plate: 'EXHIBITION · 02',
    eyebrow: 'OTAKU & CINEMA COLLECTOR ARCHIVE',
    title: 'Cinema & Anime.',
    highlight: 'Framed For Life.',
    subtitle:
      'High-contrast 300 GSM archival prints with zero-glare matte coating across Anime, Movies, F1 & Football. Bundle 5+ prints to stack extra savings.',
    cta: 'Shop Anime Archive',
    ctaLink: '/products?category=anime',
    secondaryCta: 'Explore Cinema',
    secondaryCtaLink: '/products?category=movies',
    image: roomAnimeImg,
    frameTitle: 'Collector Editions',
    frameSpec: 'A5 · A4 · A3 / Framed & Unframed',
    priceTag: 'Up to 40% Off + Bundle',
  },
  {
    id: 'custom-studio',
    plate: 'EXHIBITION · 03',
    eyebrow: 'BESPOKE FRAMING STUDIO',
    title: 'Your Photography.',
    highlight: 'Our Museum Frame.',
    subtitle:
      'Upload personal art, portraits, or minimalist typography with live DPI verification, custom framing presets, and technician pre-print proofing.',
    cta: 'Launch Custom Studio',
    ctaLink: '/customize',
    secondaryCta: 'Browse Catalog',
    secondaryCtaLink: '/products',
    image: movies2Img,
    frameTitle: 'Custom Print Studio',
    frameSpec: 'Live DPI Check & Proofing',
    priceTag: 'Custom Orders Live',
  },
  {
    id: 'solar-wobbler',
    slideType: 'solar-wobbler',
    isSpecial: true,
    plate: 'EXHIBITION · 04',
    eyebrow: '100% LIGHT-POWERED · ZERO BATTERIES',
    title: 'Solar Wobbler.',
    highlight: 'Kinetic Calm.',
    subtitle:
      'Light-powered perpetual desk companion that sways softly in natural window sunlight or desk lamp light. Zero charging, zero cables.',
    cta: 'Discover Wobbler',
    ctaLink: '/solar-wobbler',
    secondaryCta: 'Order Direct',
    secondaryCtaLink: '/solar-wobbler#models',
    image: solarWobblerMonkeyImg,
    frameTitle: 'Solar Kinetic Object',
    frameSpec: 'Dual Edition: Monkey & Sunny Bear',
    priceTag: 'Kinetic Series',
  },
];

export default function HeroCarousel() {
  const [slides, setSlides] = useState(CURATED_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeWobblerIndex, setActiveWobblerIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const stageRef = useParallaxStage({ maxRotate: 6, damping: 0.08 });
  const { allow3D } = useMotionSafe();

  const touchStartX = useRef(0);
  const mouseDownX = useRef(null);

  // Load unlimited admin-configured hero items when available (curated slides are fallback only)
  useEffect(() => {
    let active = true;
    api
      .get('/hero-items')
      .then((res) => {
        if (!active) return;
        const rows = res.data?.data || res.data || [];
        if (!Array.isArray(rows) || rows.length === 0) return;

        const apiSlides = rows
          .map((item) => {
            const p = item?.product;
            const customUrl = item?.customImage?.url;
            const prodImgs = p?.images || [];
            const chosenImg = prodImgs[item?.imageIndex || 0] || prodImgs[0];
            const isWobbler =
              item?.slideType === 'solar-wobbler' ||
              p?.category === 'solar-wobbler' ||
              (item?.ctaLink || '').includes('/solar-wobbler');
            const isGeneral = item?.slideType === 'general';

            const rawUrl =
              customUrl ||
              chosenImg?.urls?.large ||
              chosenImg?.urls?.medium ||
              chosenImg?.url ||
              (isWobbler ? solarWobblerMonkeyImg : isGeneral ? heroSwissGalleryImg : '');

            if (!rawUrl) return null;

            const categoryLabel = (p?.category || 'EXHIBITION').toUpperCase().replace(/-/g, ' ');
            const finalImage =
              typeof rawUrl === 'string' && rawUrl.includes('cloudinary.com')
                ? optimizeCloudinaryUrl(rawUrl, 'large')
                : rawUrl;

            return {
              id: `hero-api-${item._id}`,
              slideType: item.slideType || 'product',
              isSpecial: isWobbler && !customUrl && !chosenImg,
              eyebrow:
                item.eyebrow ||
                (isGeneral
                  ? '300 GSM ARCHIVAL MATTE · 64 DISTRICTS DELIVERY'
                  : isWobbler
                  ? '100% LIGHT-POWERED · ZERO BATTERIES'
                  : `${categoryLabel} · CURATED DROP`),
              title: item.title || p?.name || 'Curated Gallery Print.',
              highlight: item.highlight || 'Gallery Edition.',
              subtitle:
                item.subtitle ||
                'Museum-grade 300 GSM archival matte print engineered with deep pigment blacks and optional solid framing.',
              cta:
                item.ctaText ||
                (isWobbler ? 'Discover Wobbler' : isGeneral ? 'Shop All Posters' : 'Inspect Print'),
              ctaLink:
                item.ctaLink ||
                (isWobbler
                  ? '/solar-wobbler'
                  : p?._id
                  ? `/products/${p._id}`
                  : '/products'),
              secondaryCta:
                item.secondaryCtaText ||
                (isWobbler ? 'Order Direct' : p?.category ? 'View Category' : 'Explore Catalog'),
              secondaryCtaLink:
                item.secondaryCtaLink ||
                (isWobbler
                  ? '/solar-wobbler#models'
                  : p?.category
                  ? `/products?category=${p.category}`
                  : '/products'),
              image: finalImage,
              frameTitle: item.frameTitle || p?.name || item.title,
              frameSpec: item.frameSpec || '300 GSM Archival Pigment',
              priceTag:
                item.priceTag ||
                (p?.basePrice ? `From ৳${p.basePrice}` : 'Studio Print'),
            };
          })
          .filter(Boolean);

        if (apiSlides.length > 0) {
          const hasGeneralOverride = apiSlides.some((s) => s.slideType === 'general');
          const combined = hasGeneralOverride
            ? apiSlides
            : [CURATED_SLIDES[0], ...apiSlides];

          const numbered = combined.map((s, idx) => ({
            ...s,
            plate: `EXHIBITION · ${String(idx + 1).padStart(2, '0')}`,
          }));

          setSlides(numbered);
          setCurrentSlide(0);
        }
      })
      .catch(() => {
        // Silent fallback to curated slides
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-advance timer
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const safeIndex = currentSlide < slides.length ? currentSlide : 0;

  // Cycle wobbler edition when special slide is active
  useEffect(() => {
    if (!slides[safeIndex]?.isSpecial) return;
    const t = setInterval(() => {
      setActiveWobblerIndex((prev) => (prev + 1) % WOBBLER_MODELS.length);
    }, 4000);
    return () => clearInterval(t);
  }, [safeIndex, slides]);

  const slide = slides[safeIndex] || slides[0];
  const displayImage = slide.isSpecial ? WOBBLER_MODELS[activeWobblerIndex].image : slide.image;

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 48) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };
  const handleMouseDown = (e) => {
    mouseDownX.current = e.clientX;
  };
  const handleMouseUp = (e) => {
    if (mouseDownX.current === null) return;
    const dx = e.clientX - mouseDownX.current;
    mouseDownX.current = null;
    if (Math.abs(dx) > 64) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };

  return (
    <section
      ref={stageRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      aria-label="Featured Exhibitions"
      className="relative bg-canvas border-b border-grid overflow-hidden select-none"
      style={{
        '--rx': '0deg',
        '--ry': '0deg',
        '--px': '0px',
        '--py': '0px',
        '--sheen-x': '50%',
        '--sheen-y': '50%',
        '--scroll-p': '0',
      }}
    >
      {/* Plane 0: Architectural Drafting Grid (-40px Z) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 swiss-grid-bg opacity-55 pointer-events-none"
        style={
          allow3D
            ? {
                transform: 'translate3d(calc(var(--px) * -0.4), calc(var(--py) * -0.4), -40px)',
              }
            : undefined
        }
      />

      <div className="relative max-w-rail mx-auto border-x border-subtle">
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[560px] lg:min-h-[680px]">
          {/* Left Editorial Column (Plane 3 Typography + Controls) */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-subtle bg-canvas/90 relative z-10">
            <RegistrationCrosshair position="top-left" accent />

            <div className="flex items-center justify-between gap-4 border-b border-subtle pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 bg-vermilion inline-block" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-widest text-ink font-semibold tabular-nums">
                  {slide.plate}
                </span>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted hidden sm:inline">
                {slide.eyebrow}
              </span>
            </div>

            <div
              className="my-auto py-4"
              style={
                allow3D
                  ? {
                      transform: 'translate3d(calc(var(--px) * 0.35), calc(var(--py) * 0.35), 36px)',
                    }
                  : undefined
              }
            >
              <p className="font-mono text-xs uppercase tracking-widest text-vermilion mb-3 sm:hidden">
                {slide.eyebrow}
              </p>

              <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-bold tracking-tight leading-[0.98] text-ink mb-5">
                {slide.title}{' '}
                <span className="block text-vermilion mt-1">{slide.highlight}</span>
              </h1>

              <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-lg mb-8">
                {slide.subtitle}
              </p>

              {slide.isSpecial && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {WOBBLER_MODELS.map((model, idx) => (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setActiveWobblerIndex(idx)}
                      className={`min-h-[40px] px-3.5 py-2 border font-mono text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        activeWobblerIndex === idx
                          ? 'bg-ink text-canvas border-ink'
                          : 'bg-surface text-ink border-subtle hover:border-grid'
                      }`}
                    >
                      <LuSun className="w-3.5 h-3.5 text-vermilion" aria-hidden="true" />
                      <span>{model.name}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={slide.ctaLink}
                  className="min-h-[48px] px-6 py-3 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2.5 rounded-control transition-colors"
                >
                  <span>{slide.cta}</span>
                  <LuArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to={slide.secondaryCtaLink}
                  className="min-h-[48px] px-6 py-3 bg-transparent text-ink border border-grid hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 rounded-control transition-colors"
                >
                  <span>{slide.secondaryCta}</span>
                </Link>
              </div>
            </div>

            {/* Bottom Slide Telemetry & Controls */}
            <div className="pt-6 mt-6 border-t border-subtle flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                {slides.map((s, idx) => {
                  const active = idx === safeIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setCurrentSlide(idx)}
                      aria-label={`Go to exhibition slide ${idx + 1}: ${s.title}`}
                      className="min-h-[36px] flex-1 min-w-[6px] flex items-center cursor-pointer group"
                    >
                      <span
                        className={`block w-full h-[3px] transition-colors ${
                          active ? 'bg-vermilion' : 'bg-subtle group-hover:bg-ink-muted'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={isPaused ? 'Resume slideshow' : 'Pause slideshow'}
                  className="min-w-[40px] min-h-[40px] border border-subtle hover:border-grid inline-flex items-center justify-center text-ink cursor-pointer"
                >
                  {isPaused ? (
                    <LuPlay className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <LuPause className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  className="min-w-[40px] min-h-[40px] border border-subtle hover:border-grid inline-flex items-center justify-center text-ink cursor-pointer"
                >
                  <LuChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Next slide"
                  className="min-w-[40px] min-h-[40px] border border-subtle hover:border-grid inline-flex items-center justify-center text-ink cursor-pointer"
                >
                  <LuChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Right 2.5D Multi-Plane Framed Artwork Stage */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 bg-surface flex items-center justify-center relative perspective-1400 overflow-hidden">
            <RegistrationCrosshair position="bottom-right" />

            {/* Plane 1: Cast Shadow & Structural Backdrop (-15px Z) */}
            <div
              aria-hidden="true"
              className="w-[78%] max-w-[400px] aspect-[4/5] border border-grid/30 bg-muted-bg/60 absolute pointer-events-none"
              style={
                allow3D
                  ? {
                      transform:
                        'translate3d(calc(var(--px) * -0.5 + 16px), calc(var(--py) * -0.5 + 16px), -15px)',
                    }
                  : { transform: 'translate(12px, 12px)' }
              }
            />

            {/* Plane 2: Theme-Adaptive Museum Frame & Integrated Exhibition Placard (0px Z) */}
            <div
              className="relative w-full max-w-[420px] bg-[#111111] dark:bg-[#1C1C20] border border-grid p-2.5 sm:p-3 shadow-frame preserve-3d will-change-transform"
              style={
                allow3D
                  ? {
                      transform: 'rotateX(var(--rx)) rotateY(var(--ry)) translateZ(0)',
                    }
                  : undefined
              }
            >
              {/* Inner archival matboard */}
              <div className="bg-canvas border border-subtle p-2 sm:p-2.5 flex flex-col gap-2.5">
                {/* Artwork Viewport */}
                <div className="relative w-full aspect-[4/5] overflow-hidden bg-muted-bg border border-subtle">
                  <img
                    src={displayImage}
                    alt={`${slide.frameTitle} — VYBE Wall Art Exhibition Bangladesh`}
                    fetchpriority={safeIndex === 0 ? 'high' : 'auto'}
                    loading="eager"
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover"
                  />

                  {/* Subtle inverse anti-glare acrylic sheen */}
                  {allow3D && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'radial-gradient(circle 280px at var(--sheen-x) var(--sheen-y), rgba(255,255,255,0.18), transparent 65%)',
                      }}
                    />
                  )}
                </div>

                {/* Docked Exhibition Placard (Zero overlap over artwork) */}
                <div className="border-t border-subtle pt-2.5 px-1 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-vermilion inline-flex items-center gap-1 font-semibold">
                        <LuSparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{slide.priceTag}</span>
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-ink truncate">
                      {slide.frameTitle}
                    </p>
                    <p className="font-mono text-[10px] text-ink-muted truncate">
                      {slide.frameSpec}
                    </p>
                  </div>

                  <span className="font-mono text-[11px] text-ink-muted tabular-nums shrink-0 border border-subtle bg-surface px-2 py-1">
                    {String(safeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
