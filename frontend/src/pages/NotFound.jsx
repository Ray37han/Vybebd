import { Link } from 'react-router-dom';
import { LuArrowRight } from 'react-icons/lu';
import { useParallaxStage, useMotionSafe } from '../motion';
import SEOHead from '../components/SEOHead';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';

export default function NotFound() {
  const stageRef = useParallaxStage({ maxRotate: 8 });
  const { allow3D } = useMotionSafe();

  return (
    <>
      <SEOHead
        title="404 Exhibition Not Found | VYBE Bangladesh"
        description="The requested wall art page could not be found."
        canonicalPath="/404"
        noIndex
      />

      <div
        ref={stageRef}
        style={{ '--rx': '0deg', '--ry': '0deg' }}
        className="min-h-[80vh] bg-canvas text-ink border-b border-grid flex items-center justify-center px-4 py-12"
      >
        <div className="max-w-lg w-full text-center space-y-8">
          <div className="perspective-1400 flex justify-center">
            <div
              className="relative w-64 aspect-[3/4] border-[10px] border-ink bg-surface p-6 flex flex-col items-center justify-center shadow-frame"
              style={
                allow3D
                  ? { transform: 'rotateX(var(--rx)) rotateY(var(--ry))' }
                  : undefined
              }
            >
              <RegistrationCrosshair position="top-left" accent />
              <RegistrationCrosshair position="bottom-right" />
              <span className="font-mono text-xs uppercase tracking-widest text-vermilion mb-2">
                ERROR · 404
              </span>
              <span className="font-display text-6xl font-bold tracking-tight">404</span>
              <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted mt-3">
                Empty Frame
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-tight">
              Exhibition Room Not Found
            </h1>
            <p className="text-sm text-ink-secondary">
              This wall plate has moved or no longer exists in our archive.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/products"
              className="min-h-[48px] px-6 bg-vermilion text-white hover:bg-vermilion-hover font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 rounded-control"
            >
              <span>Browse Catalog</span>
              <LuArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/"
              className="min-h-[48px] px-6 border border-grid hover:bg-ink hover:text-canvas font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
