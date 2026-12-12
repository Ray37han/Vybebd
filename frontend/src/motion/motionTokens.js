import { useEffect, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

export const DURATION = {
  instant: 0.11,
  fast: 0.16,
  normal: 0.24,
  editorial: 0.48,
  scene: 0.65,
};

export const EASE_EXPO_OUT = [0.16, 1, 0.3, 1];
export const EASE_QUINT_OUT = [0.22, 1, 0.36, 1];
export const EASE_TACTILE = [0.2, 0, 0, 1];

/**
 * Tracks OS prefers-reduced-motion, coarse pointer devices (touch),
 * and user-selected Motion: Live / Reduced preference.
 */
export function useMotionSafe() {
  const { isReducedMotion } = useTheme();
  const [osReduced, setOsReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false
      : false
  );
  const [isCoarsePointer, setIsCoarsePointer] = useState(() =>
    typeof window !== 'undefined'
      ? (window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 768)
      : false
  );

  useEffect(() => {
    const motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const pointerMq = window.matchMedia?.('(pointer: coarse)');

    const update = () => {
      setOsReduced(motionMq?.matches ?? false);
      setIsCoarsePointer((pointerMq?.matches ?? false) || window.innerWidth < 768);
    };

    update();
    motionMq?.addEventListener?.('change', update);
    pointerMq?.addEventListener?.('change', update);
    window.addEventListener('resize', update, { passive: true });
    return () => {
      motionMq?.removeEventListener?.('change', update);
      pointerMq?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const reduced = isReducedMotion || osReduced;
  return {
    reduced,
    isCoarsePointer,
    allow3D: !reduced && !isCoarsePointer,
  };
}
