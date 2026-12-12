import { useState, useEffect } from 'react';
import { LuArrowUp } from 'react-icons/lu';

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = null;
    const check = () => {
      rafId = null;
      setVisible(window.scrollY > 420);
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 min-w-[44px] min-h-[44px] bg-canvas text-ink border border-grid hover:bg-vermilion hover:text-white hover:border-vermilion shadow-gallery inline-flex items-center justify-center transition-colors cursor-pointer"
    >
      <LuArrowUp className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
