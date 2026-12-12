import { useState, useEffect, useRef } from 'react';
import { FaInstagram, FaFacebook } from 'react-icons/fa';
import { LuArrowUpRight } from 'react-icons/lu';

const INSTAGRAM_POSTS = [
  { id: 1, shortcode: 'DZnhj5EkqGi' },
  { id: 2, shortcode: 'DZMXF2hj5qU' },
  { id: 3, shortcode: 'DeBWVmUvAfY' },
  { id: 4, shortcode: 'DfZja1ajz1t' },
  { id: 5, shortcode: 'DeHMK70j4YL' },
  { id: 6, shortcode: 'DeJ32ijj-MC' },
].map((item) => ({
  ...item,
  embedUrl: `https://www.instagram.com/p/${item.shortcode}/embed/captioned/`,
  postUrl: `https://www.instagram.com/p/${item.shortcode}/`,
}));

export default function InstagramFeed() {
  const sectionRef = useRef(null);
  const [shouldLoadEmbeds, setShouldLoadEmbeds] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || shouldLoadEmbeds) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadEmbeds(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoadEmbeds(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadEmbeds]);

  return (
    <section ref={sectionRef} className="bg-canvas border-b border-grid">
      <div className="max-w-rail mx-auto border-x border-subtle">
        <div className="p-6 sm:p-10 border-b border-subtle flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
              COMMUNITY ARCHIVE · BANGLADESH WALLS
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Collector Rooms &amp; Social Drops
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://www.instagram.com/vybe.bd/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 border border-subtle bg-surface hover:border-grid inline-flex items-center gap-2 font-mono text-xs text-ink"
            >
              <FaInstagram className="w-4 h-4" aria-hidden="true" />
              <span>@vybe.bd</span>
              <LuArrowUpRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            </a>
            <a
              href="https://www.facebook.com/vybe.bd911/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 border border-subtle bg-surface hover:border-grid inline-flex items-center gap-2 font-mono text-xs text-ink"
            >
              <FaFacebook className="w-4 h-4" aria-hidden="true" />
              <span>Facebook</span>
              <LuArrowUpRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {INSTAGRAM_POSTS.map((post) => (
            <div key={post.id} className="border border-subtle bg-surface overflow-hidden flex flex-col">
              {shouldLoadEmbeds ? (
                <iframe
                  src={post.embedUrl}
                  title={`VYBE.BD Instagram post ${post.shortcode}`}
                  className="w-full h-[460px] border-0 bg-white"
                  loading="lazy"
                  allowFullScreen
                />
              ) : (
                <div className="h-[460px] flex items-center justify-center p-4">
                  <span className="font-mono text-xs uppercase tracking-wider text-ink-muted">
                    Loading feed...
                  </span>
                </div>
              )}
              <div className="p-3 border-t border-subtle bg-canvas flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  @vybe.bd
                </span>
                <a
                  href={post.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] uppercase tracking-wider text-ink-secondary hover:text-vermilion inline-flex items-center gap-1"
                >
                  <span>View on Instagram</span>
                  <LuArrowUpRight className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
