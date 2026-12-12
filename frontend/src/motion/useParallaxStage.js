import { useEffect, useRef } from 'react';
import { useMotionSafe } from './motionTokens';

/**
 * 2.5D Multi-Plane Parallax Engine
 * Updates CSS variables (--rx, --ry, --px, --py, --sheen-x, --sheen-y, --scroll-p)
 * directly on the target container via rAF damped lerp (zero React re-renders).
 */
export function useParallaxStage(options = {}) {
  const { maxRotate = 6, damping = 0.08, disabled = false } = options;
  const stageRef = useRef(null);
  const { allow3D } = useMotionSafe();

  useEffect(() => {
    const el = stageRef.current;
    if (!el || disabled || !allow3D) {
      if (el) {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.style.setProperty('--px', '0px');
        el.style.setProperty('--py', '0px');
        el.style.setProperty('--sheen-x', '50%');
        el.style.setProperty('--sheen-y', '50%');
        el.style.setProperty('--scroll-p', '0');
      }
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let targetScroll = 0;
    let curScroll = 0;
    let rafId = null;

    const tick = () => {
      curX += (targetX - curX) * damping;
      curY += (targetY - curY) * damping;
      curScroll += (targetScroll - curScroll) * damping;

      const rx = (-curY * maxRotate).toFixed(3);
      const ry = (curX * maxRotate).toFixed(3);
      const px = (curX * 18).toFixed(2);
      const py = (curY * 18).toFixed(2);
      const sheenX = (50 - curX * 35).toFixed(2);
      const sheenY = (50 - curY * 35).toFixed(2);

      el.style.setProperty('--rx', `${rx}deg`);
      el.style.setProperty('--ry', `${ry}deg`);
      el.style.setProperty('--px', `${px}px`);
      el.style.setProperty('--py', `${py}px`);
      el.style.setProperty('--sheen-x', `${sheenX}%`);
      el.style.setProperty('--sheen-y', `${sheenY}%`);
      el.style.setProperty('--scroll-p', curScroll.toFixed(4));

      const settled =
        Math.abs(targetX - curX) < 0.001 &&
        Math.abs(targetY - curY) < 0.001 &&
        Math.abs(targetScroll - curScroll) < 0.001;

      if (!settled) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const p = Math.min(1, Math.max(-1, (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh));
      targetScroll = p;
      schedule();
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
    };
  }, [allow3D, damping, disabled, maxRotate]);

  return stageRef;
}
