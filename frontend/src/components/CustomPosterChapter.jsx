import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { LuArrowRight, LuUpload, LuLayers, LuMaximize2 } from 'react-icons/lu';
import { productsAPI } from '../api';
import { RevealText } from '../motion';
import RegistrationCrosshair from './ui/RegistrationCrosshair';
import { optimizeCloudinaryUrl } from '../utils/optimizeImage';
import animeImg from './images/ANIME.webp';

const FRAME_STYLES = [
  { id: 'black', label: 'Matte Black', frameBg: 'bg-[#111111]', swatch: '#111111' },
  { id: 'white', label: 'Gallery White', frameBg: 'bg-[#EAEAE6]', swatch: '#EAEAE6' },
  { id: 'woody', label: 'Warm Oak', frameBg: 'bg-[#8B5E3C]', swatch: '#8B5E3C' },
  { id: 'none', label: 'Unframed', frameBg: 'bg-transparent border border-dashed border-grid/50', swatch: 'transparent' },
];

const SCALE_SIZES = [
  { name: 'A5', dims: '5.8 × 8.3 in', widthPct: 68 },
  { name: 'A4', dims: '8.3 × 11.7 in', widthPct: 82 },
  { name: 'A3', dims: '11.7 × 16.5 in', widthPct: 96 },
];

export default function CustomPosterChapter() {
  const [selectedFrame, setSelectedFrame] = useState(FRAME_STYLES[0]);
  const [selectedSize, setSelectedSize] = useState(SCALE_SIZES[2]); // A3
  const [samplePoster, setSamplePoster] = useState(animeImg);

  useEffect(() => {
    let active = true;
    productsAPI
      .getAll({ limit: 1, sort: '-sold', productType: 'poster' })
      .then((res) => {
        if (!active) return;
        const first = (res?.data || res?.products || [])[0];
        const url = first?.images?.[0]?.urls?.large || first?.images?.[0]?.url;
        if (url) setSamplePoster(optimizeCloudinaryUrl(url, 'large'));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="bg-surface border-b border-grid">
      <div className="max-w-rail mx-auto border-x border-subtle grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Live Scaled Architectural Frame Canvas */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 border-b lg:border-b-0 lg:border-r border-subtle flex flex-col justify-between gap-6 relative bg-canvas">
          <RegistrationCrosshair position="top-left" accent />

          <div className="flex items-center justify-between border-b border-subtle pb-3">
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              STUDIO PREVIEW · {selectedFrame.label.toUpperCase()}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest text-vermilion tabular-nums">
              {selectedSize.name} ({selectedSize.dims})
            </span>
          </div>

          <div className="py-4 flex items-center justify-center min-h-[380px] sm:min-h-[430px] relative swiss-grid-bg">
            {/* Architectural SVG Dimension Ticks */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] text-ink-muted/40"
              viewBox="0 0 400 400"
              preserveAspectRatio="none"
              fill="none"
            >
              <line x1="12" y1="20" x2="12" y2="380" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="20" y1="388" x2="380" y2="388" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
            </svg>

            {/* Dynamically Scaled Physical Frame */}
            <div
              className="transition-[width] duration-300 ease-expo-out mx-auto"
              style={{ width: `${selectedSize.widthPct}%`, maxWidth: '320px' }}
            >
              <div className={`p-3 shadow-frame transition-colors duration-200 ${selectedFrame.frameBg}`}>
                <div className="p-2.5 bg-white">
                  <div className="relative aspect-[3/4] w-full overflow-hidden border border-subtle bg-muted-bg">
                    <img
                      src={samplePoster}
                      alt="Custom framed poster preview at VYBE Studio"
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2.5 left-2.5 bg-canvas/95 border border-grid px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink tabular-nums">
                      300 GSM · {selectedSize.name}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Frame & Size Switchers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-subtle">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
                Frame Bezel
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FRAME_STYLES.map((frame) => (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setSelectedFrame(frame)}
                    className={`min-h-[36px] px-2.5 py-1 border font-mono text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      selectedFrame.id === frame.id
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-surface text-ink border-subtle hover:border-grid'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 border border-grid/50 inline-block"
                      style={{ backgroundColor: frame.swatch }}
                      aria-hidden="true"
                    />
                    <span>{frame.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted mb-2">
                Format Scale
              </p>
              <div className="flex flex-wrap gap-1">
                {SCALE_SIZES.map((sz) => (
                  <button
                    key={sz.name}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-h-[36px] min-w-[40px] px-2 border font-mono text-xs cursor-pointer transition-colors ${
                      selectedSize.name === sz.name
                        ? 'bg-vermilion text-white border-vermilion'
                        : 'bg-surface text-ink border-subtle hover:border-grid'
                    }`}
                  >
                    {sz.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Studio Manifesto & CTA */}
        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-center gap-6">
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion font-semibold">
            CHAPTER 03 · CUSTOM PRINT STUDIO
          </p>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.02] text-ink">
            <RevealText>Upload Your Art.</RevealText>{' '}
            <span className="block text-ink-secondary">We Frame &amp; Deliver.</span>
          </h2>

          <p className="text-base text-ink-secondary leading-relaxed max-w-lg">
            Turn personal photography, album covers, illustrations, or minimal typography into
            archival 300 GSM wall prints. Real-time DPI verification, bespoke text overlays, and
            solid wood or matte frames reviewed by our print technicians before production.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-y border-subtle py-5">
            <div className="flex items-start gap-2.5">
              <LuUpload className="w-4 h-4 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-mono text-xs font-semibold text-ink">Direct Upload</p>
                <p className="text-xs text-ink-muted">High-res JPG, PNG, WebP</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <LuLayers className="w-4 h-4 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-mono text-xs font-semibold text-ink">300 GSM Matte</p>
                <p className="text-xs text-ink-muted">Non-glare archival ink</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <LuMaximize2 className="w-4 h-4 text-vermilion shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-mono text-xs font-semibold text-ink">A5 to A3</p>
                <p className="text-xs text-ink-muted">Custom inch ratios</p>
              </div>
            </div>
          </div>

          <div>
            <Link
              to="/customize"
              className="min-h-[48px] px-7 py-3.5 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2.5 rounded-control transition-colors"
            >
              <span>Launch Custom Studio</span>
              <LuArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
