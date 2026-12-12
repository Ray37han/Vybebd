import { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { LuSun, LuArrowRight, LuBatteryCharging, LuBox, LuImage } from 'react-icons/lu';
import { RevealText } from '../motion';
import RegistrationCrosshair from './ui/RegistrationCrosshair';
import solarWobblerMonkeyImg from './images/SOLAR_WOBBLER_MONKEY.webp';
import solarWobblerBearImg from './images/SOLAR_WOBBLER_BEAR.webp';

const SolarWobbler3D = lazy(() => import('./SolarWobbler3D'));

const EDITIONS = [
  { id: 'monkey', label: 'Monkey Edition', code: 'SW-01', img: solarWobblerMonkeyImg },
  { id: 'bear', label: 'Sunny Bear Edition', code: 'SW-02', img: solarWobblerBearImg },
];

export default function SolarWobblerChapter() {
  const [editionIdx, setEditionIdx] = useState(0);
  const [lightIntensity, setLightIntensity] = useState(75);
  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'photo'

  const edition = EDITIONS[editionIdx];
  const wobbleDuration = (6.2 - (lightIntensity / 100) * 4.2).toFixed(2) + 's';

  return (
    <section className="bg-canvas border-b border-grid">
      <div className="max-w-rail mx-auto border-x border-subtle grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Editorial Copy & Ambient Light Simulator */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-6 border-b lg:border-b-0 lg:border-r border-subtle">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
            <LuSun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CHAPTER 04 · KINETIC LIVING OBJECT</span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.02] text-ink">
            <RevealText>Solar Wobbler.</RevealText>{' '}
            <span className="block text-ink-secondary">Powered Only By Light.</span>
          </h2>

          <p className="text-base text-ink-secondary leading-relaxed max-w-lg">
            Engineered with an integrated photovoltaic cell that converts ambient window sunlight or
            desk lamp illumination into continuous pendulum motion. Zero batteries, zero USB cords.
          </p>

          {/* Architectural SVG Photovoltaic Principle Diagram */}
          <div className="p-3.5 border border-subtle bg-surface/60 flex items-center gap-4">
            <svg
              viewBox="0 0 120 44"
              className="w-28 h-10 shrink-0 text-ink"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="18" cy="14" r="6" stroke="#E10600" strokeWidth="1.5" />
              <path d="M27 17 L48 27" stroke="#E10600" strokeWidth="1.2" strokeDasharray="2 2" />
              <rect x="50" y="24" width="24" height="12" stroke="currentColor" strokeWidth="1.4" />
              <line x1="56" y1="24" x2="56" y2="36" stroke="currentColor" strokeWidth="1" />
              <line x1="62" y1="24" x2="62" y2="36" stroke="currentColor" strokeWidth="1" />
              <line x1="68" y1="24" x2="68" y2="36" stroke="currentColor" strokeWidth="1" />
              <path d="M78 30 H96" stroke="currentColor" strokeWidth="1.4" />
              <path d="M98 20 C104 16, 108 16, 112 20" stroke="#E10600" strokeWidth="1.4" />
              <circle cx="105" cy="30" r="6" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <div className="font-mono text-[11px] text-ink-secondary leading-snug">
              <span className="text-ink font-semibold block">PHOTOVOLTAIC → MAGNETIC COIL</span>
              <span>Drag the 3D model or adjust lux to test real-time sway.</span>
            </div>
          </div>

          {/* Interactive Light-Intensity Simulator */}
          <div className="p-4 border border-subtle bg-surface space-y-3">
            <div className="flex items-center justify-between font-mono text-xs">
              <label htmlFor="wobbler-light-slider" className="uppercase tracking-wider text-ink">
                Ambient Light Simulator
              </label>
              <span className="tabular-nums text-vermilion font-semibold">
                {lightIntensity}% LUX · {wobbleDuration} CYCLE
              </span>
            </div>
            <input
              id="wobbler-light-slider"
              type="range"
              min="20"
              max="100"
              value={lightIntensity}
              onChange={(e) => setLightIntensity(Number(e.target.value))}
              className="w-full accent-[#E10600] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              <span>Indoor Shade</span>
              <span>Desk Lamp</span>
              <span>Window Sunlight</span>
            </div>
          </div>

          {/* Dual Edition Toggle */}
          <div className="flex flex-wrap gap-2">
            {EDITIONS.map((ed, idx) => (
              <button
                key={ed.id}
                type="button"
                onClick={() => setEditionIdx(idx)}
                className={`min-h-[44px] px-4 py-2 border font-mono text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                  editionIdx === idx
                    ? 'bg-ink text-canvas border-ink'
                    : 'bg-surface text-ink border-subtle hover:border-grid'
                }`}
              >
                {ed.code} · {ed.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/solar-wobbler"
              className="min-h-[48px] px-7 py-3.5 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2.5 rounded-control transition-colors"
            >
              <span>Inspect Solar Wobbler</span>
              <LuArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <span className="font-mono text-xs text-ink-muted inline-flex items-center gap-1.5">
              <LuBatteryCharging className="w-4 h-4 text-status-success" aria-hidden="true" />
              Zero Charging Needed
            </span>
          </div>
        </div>

        {/* Right: Interactive 3D Model / Studio Photo Stage */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 bg-surface relative flex flex-col justify-between gap-4 overflow-hidden">
          <RegistrationCrosshair position="top-right" accent />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: lightIntensity / 120,
              background: `linear-gradient(${120 + (lightIntensity - 50) * 0.4}deg, rgba(225,6,0,0.08) 0%, rgba(255,215,140,0.18) 45%, transparent 75%)`,
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              {edition.code} · {edition.label}
            </span>
            <div className="inline-flex border border-grid bg-canvas">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`min-h-[36px] px-3 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === '3d' ? 'bg-ink text-canvas font-semibold' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <LuBox className="w-3.5 h-3.5" aria-hidden="true" />
                <span>3D Model</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('photo')}
                className={`min-h-[36px] px-3 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'photo' ? 'bg-ink text-canvas font-semibold' : 'text-ink-secondary hover:text-ink'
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
                      src={edition.img}
                      alt={`${edition.label} Solar Wobbler — VYBE Bangladesh`}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  }
                >
                  <SolarWobbler3D
                    edition={edition.id}
                    lightIntensity={lightIntensity}
                    fallbackImage={edition.img}
                    fallbackAlt={`${edition.label} Solar Wobbler — VYBE Bangladesh`}
                  />
                </Suspense>
              ) : (
                <img
                  src={edition.img}
                  alt={`${edition.label} Solar Wobbler Kinetic Art — VYBE Bangladesh`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover vybe-wobble-sway"
                  style={{ '--wobble-speed': wobbleDuration }}
                />
              )}
            </div>
            <div className="pt-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-ink shrink-0">
              <span>{edition.label}</span>
              <span className="text-vermilion tabular-nums">ACTIVE · {edition.code}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
