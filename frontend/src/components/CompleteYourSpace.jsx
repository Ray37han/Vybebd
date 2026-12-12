import { Link } from 'react-router-dom';
import { LuArrowRight, LuSun, LuLayers } from 'react-icons/lu';

export default function CompleteYourSpace({ mode = 'poster' }) {
  if (mode === 'wobbler') {
    return (
      <section aria-label="Pair with wall art" className="border border-subtle bg-surface p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
              COMPLETE YOUR DESK SETUP
            </p>
            <h3 className="font-display text-xl font-bold text-ink">
              Pair With 300 GSM Wall Art Posters
            </h3>
            <p className="text-sm text-ink-secondary mt-1">
              Combine your Solar Wobbler with Anime, F1, or Minimalist prints.
            </p>
          </div>
          <Link
            to="/products"
            className="min-h-[44px] px-5 py-2.5 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <LuLayers className="w-4 h-4" aria-hidden="true" />
            <span>Explore Posters</span>
            <LuArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Complete your space with Solar Wobbler" className="border border-subtle bg-surface p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 border border-grid bg-canvas flex items-center justify-center shrink-0">
            <LuSun className="w-5 h-5 text-vermilion" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
              KINETIC DESK ADD-ON
            </p>
            <h3 className="font-display text-lg font-bold text-ink">
              Solar Wobbler — Zero Battery Motion
            </h3>
            <p className="text-sm text-ink-secondary mt-0.5">
              Powered strictly by window sunlight or desk lamps. Zero charging required.
            </p>
          </div>
        </div>
        <Link
          to="/solar-wobbler"
          className="min-h-[44px] px-5 py-2.5 border border-grid bg-canvas hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 shrink-0 transition-colors"
        >
          <span>Inspect Wobbler</span>
          <LuArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
