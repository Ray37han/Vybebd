import { useCallback } from 'react';
import { useMotionSafe } from './motionTokens';

/**
 * Launches a lightweight GPU-composited thumbnail clone along a quadratic
 * Bezier arc into the Navbar [data-cart-target] badge, then triggers a pulse.
 */
export function useFlyToCart() {
  const { allow3D } = useMotionSafe();

  return useCallback(
    (sourceEl, imageUrl) => {
      const target = document.querySelector('[data-cart-target]');
      if (!target) return;

      if (!allow3D || !sourceEl) {
        target.animate?.(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
          { duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
        );
        return;
      }

      const startRect = sourceEl.getBoundingClientRect();
      const endRect = target.getBoundingClientRect();
      if (!startRect.width || !endRect.width) return;

      const flyer = document.createElement('div');
      flyer.setAttribute('aria-hidden', 'true');
      Object.assign(flyer.style, {
        position: 'fixed',
        left: `${startRect.left + startRect.width / 2 - 22}px`,
        top: `${startRect.top + startRect.height / 2 - 28}px`,
        width: '44px',
        height: '56px',
        zIndex: '9999',
        pointerEvents: 'none',
        border: '1px solid #111111',
        background: imageUrl ? `url("${imageUrl}") center/cover no-repeat` : '#E10600',
        boxShadow: '0 12px 24px rgba(17,17,17,0.28)',
        willChange: 'transform, opacity',
      });
      document.body.appendChild(flyer);

      const dx = endRect.left + endRect.width / 2 - (startRect.left + startRect.width / 2);
      const dy = endRect.top + endRect.height / 2 - (startRect.top + startRect.height / 2);
      const startTime = performance.now();
      const duration = 480;

      const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        // Quadratic Bezier curve lifting upward slightly before landing
        const ease = 1 - Math.pow(1 - t, 3);
        const cx = dx * 0.5;
        const cy = Math.min(dy, -90);
        const x = 2 * (1 - ease) * ease * cx + ease * ease * dx;
        const y = 2 * (1 - ease) * ease * cy + ease * ease * dy;
        const scale = 1 - ease * 0.72;
        const opacity = t > 0.8 ? 1 - (t - 0.8) * 5 : 1;

        flyer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        flyer.style.opacity = String(Math.max(0, opacity));

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          flyer.remove();
          target.animate?.(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.24)' }, { transform: 'scale(1)' }],
            { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
          );
        }
      };

      requestAnimationFrame(step);
    },
    [allow3D]
  );
}
