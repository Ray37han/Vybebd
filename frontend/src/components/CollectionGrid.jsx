import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowUpRight } from 'react-icons/lu';
import { CURATED_COLLECTIONS } from '../constants/categories';
import { RevealText } from '../motion';
import RegistrationCrosshair from './ui/RegistrationCrosshair';

export default function CollectionGrid() {
  const [activeIdx, setActiveIdx] = useState(0);
  const activeCol = CURATED_COLLECTIONS[activeIdx] || CURATED_COLLECTIONS[0];

  return (
    <section className="bg-canvas border-b border-grid">
      {/* Architectural Marquee Bar */}
      <div className="border-b border-subtle bg-surface overflow-hidden py-2.5">
        <div className="animate-swiss-marquee font-mono text-[11px] uppercase tracking-widest text-ink-secondary">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8 whitespace-nowrap">
              <span>ARCHIVAL 300 GSM PIGMENT PRINTS</span>
              <span className="text-vermilion">+</span>
              <span>33 CURATED CATEGORIES</span>
              <span className="text-vermilion">+</span>
              <span>CUSTOM FRAMING: BLACK · WHITE · WOODY</span>
              <span className="text-vermilion">+</span>
              <span>SOLAR WOBBLER KINETIC ART</span>
              <span className="text-vermilion">+</span>
              <span>64 DISTRICTS BANGLADESH DELIVERY</span>
              <span className="text-vermilion">+</span>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-rail mx-auto border-x border-subtle">
        {/* Section Header */}
        <div className="p-6 sm:p-10 border-b border-subtle flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              INDEX · ARCHIVE COLLECTIONS
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-ink">
              <RevealText>Shop by Passion</RevealText>
            </h2>
          </div>
          <Link
            to="/products"
            className="min-h-[44px] px-5 py-2.5 border border-grid font-mono text-xs uppercase tracking-wider font-semibold text-ink hover:bg-ink hover:text-canvas inline-flex items-center gap-2 transition-colors self-start md:self-auto"
          >
            <span>Browse All 33 Categories</span>
            <LuArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Desktop: Asymmetric Editorial Index + Sticky Clip-Path Preview */}
        <div className="hidden lg:grid grid-cols-12">
          <div className="col-span-7 divide-y divide-subtle border-r border-subtle">
            {CURATED_COLLECTIONS.map((col, idx) => {
              const isActive = idx === activeIdx;
              return (
                <Link
                  key={col.value}
                  to={col.to}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  className={`px-8 py-4 flex items-center justify-between gap-4 transition-colors ${
                    isActive ? 'bg-ink text-canvas' : 'bg-canvas text-ink hover:bg-surface'
                  }`}
                >
                  <div className="flex items-center gap-6 min-w-0">
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'text-vermilion font-semibold' : 'text-ink-muted'
                      }`}
                    >
                      {col.code}
                    </span>
                    <span className="font-display text-xl font-bold tracking-tight truncate">
                      {col.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span
                      className={`text-xs hidden xl:inline ${
                        isActive ? 'text-canvas/75' : 'text-ink-muted'
                      }`}
                    >
                      {col.tagline}
                    </span>
                    <LuArrowUpRight
                      className={`w-4 h-4 ${isActive ? 'text-vermilion' : 'text-ink-muted'}`}
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Sticky Live Preview Plate */}
          <div className="col-span-5 p-8 bg-surface flex items-center justify-center">
            <div className="sticky top-24 w-full max-w-[380px] relative">
              <RegistrationCrosshair position="top-left" accent />
              <RegistrationCrosshair position="bottom-right" />
              <Link to={activeCol.to} className="block border border-grid bg-canvas p-3 shadow-gallery group">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted-bg border border-subtle">
                  <img
                    key={activeCol.value}
                    src={activeCol.img}
                    alt={`${activeCol.label} Posters Bangladesh — VYBE`}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-expo-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="pt-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion">
                      {activeCol.code} · EXHIBITION
                    </p>
                    <p className="font-display text-lg font-bold text-ink">{activeCol.label}</p>
                  </div>
                  <span className="font-mono text-xs uppercase tracking-wider px-3 py-1.5 bg-ink text-canvas group-hover:bg-vermilion transition-colors">
                    Open →
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet: Clean Snap Rail */}
        <div className="lg:hidden p-4 overflow-x-auto flex gap-3 snap-x snap-mandatory">
          {CURATED_COLLECTIONS.map((col) => (
            <Link
              key={col.value}
              to={col.to}
              className="snap-start shrink-0 w-[68%] sm:w-[42%] border border-subtle bg-canvas p-2.5 flex flex-col gap-2.5"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted-bg border border-subtle">
                <img
                  src={col.img}
                  alt={`${col.label} Posters Bangladesh — VYBE`}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-vermilion">
                    {col.code}
                  </p>
                  <p className="font-display text-base font-bold text-ink">{col.label}</p>
                </div>
                <LuArrowUpRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
