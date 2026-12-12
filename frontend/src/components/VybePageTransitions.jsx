import { AnimatePresence, m } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { DURATION, EASE_EXPO_OUT, useMotionSafe } from '../motion/motionTokens';
import './PageTransitions.css';

/**
 * 3D Architectural Gallery Vault Route Transition
 * Uses AnimatePresence keyed by pathname (not search params) and degrades
 * cleanly to a 160ms crossfade on mobile / reduced-motion.
 */
const VybePageTransitions = ({ children, location, className = '' }) => {
  const { allow3D, reduced } = useMotionSafe();
  const routeKey = location?.pathname || '/';

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const variants = allow3D
    ? {
        initial: {
          opacity: 0,
          y: 16,
          z: 40,
        },
        animate: {
          opacity: 1,
          y: 0,
          z: 0,
          transition: {
            duration: 0.32,
            ease: EASE_EXPO_OUT,
          },
        },
        exit: {
          opacity: 0,
          z: -60,
          rotateX: 2,
          transition: {
            duration: 0.18,
            ease: EASE_EXPO_OUT,
          },
        },
      }
    : {
        initial: { opacity: 0 },
        animate: {
          opacity: 1,
          transition: { duration: DURATION.fast },
        },
        exit: {
          opacity: 0,
          transition: { duration: DURATION.fast },
        },
      };

  return (
    <div className={`pt-perspective ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={routeKey}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={allow3D ? { transformStyle: 'preserve-3d' } : undefined}
        >
          {children}
        </m.div>
      </AnimatePresence>
    </div>
  );
};

export const withVybeTransition = (Component) => {
  return (props) => (
    <VybePageTransitions className="min-h-screen">
      <Component {...props} />
    </VybePageTransitions>
  );
};

export const useVybeTransition = () => {
  const navigate = useNavigate();

  const transitionTo = (path, transitionType = null) => {
    if (transitionType) {
      sessionStorage.setItem('nextTransition', transitionType.toString());
    }
    navigate(path);
  };

  return { transitionTo };
};

export default VybePageTransitions;
