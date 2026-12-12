import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowRight, LuLayers } from 'react-icons/lu';
import { productsAPI } from '../api';
import { RevealText } from '../motion';

// Matches Cart.jsx & QuickCheckout.jsx exact bundle discount tiers
const BUNDLE_TIERS = [
  { min: 2, label: 'Duo Pack (2–4)', discount: 5 },
  { min: 5, label: 'Studio Wall (5–9)', discount: 10 },
  { min: 10, label: 'Gallery Grid (10+)', discount: 15 },
];

const FORMAT_ORDER = ['A5', 'A4', 'A3'];

export default function BundleSection() {
  const [posterCount, setPosterCount] = useState(5);
  const [selectedFormat, setSelectedFormat] = useState('A4');
  const [sizeRates, setSizeRates] = useState({});
  const [loadingRates, setLoadingRates] = useState(true);

  useEffect(() => {
    let active = true;
    productsAPI
      .getAll({ limit: 24, productType: 'poster' })
      .then((res) => {
        if (!active) return;
        const list = res?.data || res?.products || [];
        const buckets = {};

        list.forEach((p) => {
          const baseSale = Number(p?.basePrice || 0);
          const baseOrig = Number(p?.originalPrice || 0);

          if (Array.isArray(p?.sizes) && p.sizes.length > 0) {
            p.sizes.forEach((s) => {
              if ((s.tier || 'Standard') !== 'Standard') return;
              const name = s.name;
              const price = Number(s.price || 0);
              const orig = Number(s.originalPrice || Math.round(price / 0.75));
              if (!name || price <= 0) return;
              if (!buckets[name]) buckets[name] = { prices: [], origs: [] };
              buckets[name].prices.push(price);
              buckets[name].origs.push(orig > price ? orig : price);
            });
          } else if (baseSale > 0) {
            if (!buckets.A4) buckets.A4 = { prices: [], origs: [] };
            buckets.A4.prices.push(baseSale);
            buckets.A4.origs.push(baseOrig > baseSale ? baseOrig : baseSale);
          }
        });

        const computed = {};
        Object.entries(buckets).forEach(([sz, data]) => {
          const sortedPrices = [...data.prices].sort((a, b) => a - b);
          const sortedOrigs = [...data.origs].sort((a, b) => a - b);
          const mid = Math.floor(sortedPrices.length / 2);
          computed[sz] = {
            unitPrice: sortedPrices[mid],
            originalPrice: sortedOrigs[mid],
          };
        });

        if (Object.keys(computed).length > 0) {
          setSizeRates(computed);
          if (!computed[selectedFormat]) {
            const firstAvail = FORMAT_ORDER.find((f) => computed[f]) || Object.keys(computed)[0];
            setSelectedFormat(firstAvail);
          }
        }
      })
      .catch(() => {
        // leave empty -> UI handles gracefully
      })
      .finally(() => {
        if (active) setLoadingRates(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const availableFormats = useMemo(() => {
    const keys = Object.keys(sizeRates);
    return FORMAT_ORDER.filter((f) => keys.includes(f));
  }, [sizeRates]);

  const activeRate = sizeRates[selectedFormat] || sizeRates.A4 || Object.values(sizeRates)[0] || null;

  const activeTier =
    posterCount >= 10
      ? BUNDLE_TIERS[2]
      : posterCount >= 5
      ? BUNDLE_TIERS[1]
      : posterCount >= 2
      ? BUNDLE_TIERS[0]
      : { label: 'Single Print', discount: 0 };

  const unitSale = activeRate?.unitPrice || 0;
  const unitOrig = activeRate?.originalPrice || unitSale;

  const retailTotal = posterCount * unitOrig;
  const catalogSubtotal = posterCount * unitSale;
  const bundleDiscountAmt = Math.round((catalogSubtotal * activeTier.discount) / 100);
  const finalTotal = catalogSubtotal - bundleDiscountAmt;
  const totalCombinedSavings = Math.max(0, retailTotal - finalTotal);
  const effectivePct = retailTotal > 0 ? Math.round((totalCombinedSavings / retailTotal) * 100) : 0;

  return (
    <section className="bg-[#111111] dark:bg-surface text-[#F5F5F2] dark:text-ink border-b border-grid">
      <div className="max-w-rail mx-auto border-x border-white/15 dark:border-grid grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Tier Architecture */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 border-b lg:border-b-0 lg:border-r border-white/15 dark:border-grid flex flex-col justify-between gap-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-3 font-semibold">
              CHAPTER 05 · MULTI-PRINT SAVINGS ENGINE
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.02] mb-4">
              <RevealText>Build a Gallery Wall.</RevealText>{' '}
              <span className="block text-[#B4B4AE] dark:text-ink-secondary">Stack Extra Bundle Off.</span>
            </h2>
            <p className="text-base text-[#B4B4AE] dark:text-ink-secondary max-w-lg leading-relaxed">
              Combine any posters across Anime, Football, Formula 1, Movies, or Custom Studio.
              Multi-poster orders unlock automatic extra bundle savings on top of catalog sale prices.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {BUNDLE_TIERS.map((tier) => {
              const selected = activeTier.discount === tier.discount;
              return (
                <button
                  key={tier.min}
                  type="button"
                  onClick={() => setPosterCount(tier.min)}
                  className={`p-4 text-left border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-vermilion border-vermilion text-white'
                      : 'bg-white/5 dark:bg-elevated border-white/20 dark:border-grid text-[#F5F5F2] dark:text-ink hover:border-white/60 dark:hover:border-ink'
                  }`}
                >
                  <p className="font-mono text-2xl font-bold tabular-nums mb-1">
                    +{tier.discount}% OFF
                  </p>
                  <p className="font-mono text-[11px] uppercase tracking-wider opacity-90">
                    {tier.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Database Savings Ledger */}
        <div className="lg:col-span-5 p-6 sm:p-10 lg:p-14 flex flex-col justify-between gap-6 bg-white/[0.03] dark:bg-elevated">
          <div className="space-y-5">
            {availableFormats.length > 0 && (
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#8C8C86] dark:text-ink-muted mb-2">
                  Format (Live Database Price)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {availableFormats.map((fmt) => {
                    const active = selectedFormat === fmt;
                    const rate = sizeRates[fmt];
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setSelectedFormat(fmt)}
                        className={`min-h-[38px] px-3 py-1.5 border font-mono text-xs tabular-nums cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#F5F5F2] text-[#111111] border-[#F5F5F2] font-bold'
                            : 'bg-white/5 dark:bg-surface text-[#F5F5F2] dark:text-ink border-white/20 dark:border-grid hover:border-white/60 dark:hover:border-ink'
                        }`}
                      >
                        {fmt} · ৳{rate.unitPrice}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider">
              <label htmlFor="bundle-count-range" className="flex items-center gap-2">
                <LuLayers className="w-4 h-4 text-vermilion" aria-hidden="true" />
                <span>Poster Count</span>
              </label>
              <span className="text-xl font-bold tabular-nums">{posterCount} Prints</span>
            </div>

            <input
              id="bundle-count-range"
              type="range"
              min="1"
              max="15"
              value={posterCount}
              onChange={(e) => setPosterCount(Number(e.target.value))}
              className="w-full accent-[#E10600] cursor-pointer"
            />

            {loadingRates || !activeRate ? (
              <div className="border-y border-white/15 dark:border-grid py-6 font-mono text-xs uppercase tracking-wider text-[#8C8C86] dark:text-ink-muted">
                Syncing live catalog prices from database...
              </div>
            ) : (
              <div className="border-y border-white/15 dark:border-grid py-4 space-y-2.5 font-mono text-sm tabular-nums">
                <div className="flex justify-between text-[#B4B4AE] dark:text-ink-secondary">
                  <span>Active Bundle Tier</span>
                  <span className="text-[#F5F5F2] dark:text-ink">{activeTier.label}</span>
                </div>
                {retailTotal > catalogSubtotal && (
                  <div className="flex justify-between text-[#8C8C86] dark:text-ink-muted">
                    <span>Original Retail ({selectedFormat})</span>
                    <span className="line-through">৳{retailTotal.toLocaleString('en-BD')}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#B4B4AE] dark:text-ink-secondary">
                  <span>Catalog Subtotal ({posterCount} × ৳{unitSale})</span>
                  <span>৳{catalogSubtotal.toLocaleString('en-BD')}</span>
                </div>
                {bundleDiscountAmt > 0 && (
                  <div className="flex justify-between text-vermilion font-semibold">
                    <span>Extra Bundle Tier (-{activeTier.discount}%)</span>
                    <span>-৳{bundleDiscountAmt.toLocaleString('en-BD')}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t border-white/15 dark:border-grid">
                  <span>Bundle Total</span>
                  <div className="text-right">
                    <span>৳{finalTotal.toLocaleString('en-BD')}</span>
                    {totalCombinedSavings > 0 && (
                      <span className="block text-[11px] font-normal text-status-success">
                        Save ৳{totalCombinedSavings.toLocaleString('en-BD')} ({effectivePct}% total off)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link
            to="/products"
            className="min-h-[48px] px-6 py-3.5 bg-[#F5F5F2] text-[#111111] hover:bg-vermilion hover:text-white font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Start Building Bundle</span>
            <LuArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
