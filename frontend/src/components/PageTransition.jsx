import { m } from 'framer-motion';
import { EASE_EXPO_OUT, DURATION, useMotionSafe } from '../motion/motionTokens';

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  enter: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.normal, ease: EASE_EXPO_OUT },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: DURATION.fast, ease: EASE_EXPO_OUT },
  },
};

const PageTransition = ({ children }) => {
  const { reduced } = useMotionSafe();
  if (reduced) return <>{children}</>;

  return (
    <m.div initial="initial" animate="enter" exit="exit" variants={pageVariants}>
      {children}
    </m.div>
  );
};

export const ScrollReveal = ({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}) => {
  const { reduced } = useMotionSafe();
  if (reduced) return <div className={className}>{children}</div>;

  const offsets = {
    up: { y: 20, x: 0 },
    down: { y: -20, x: 0 },
    left: { y: 0, x: -20 },
    right: { y: 0, x: 20 },
    scale: { y: 0, x: 0 },
  };
  const offset = offsets[direction] || offsets.up;

  return (
    <m.div
      className={className}
      initial={{ opacity: 0, ...offset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: DURATION.editorial, delay, ease: EASE_EXPO_OUT }}
    >
      {children}
    </m.div>
  );
};

export const StaggerContainer = ({ children, className = '' }) => {
  const { reduced } = useMotionSafe();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <m.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
      variants={{
        visible: {
          transition: { staggerChildren: 0.05 },
        },
      }}
    >
      {children}
    </m.div>
  );
};

export const StaggerItem = ({ children, className = '' }) => {
  const { reduced } = useMotionSafe();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <m.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: DURATION.normal, ease: EASE_EXPO_OUT },
        },
      }}
    >
      {children}
    </m.div>
  );
};

export const FadeInWhenVisible = ({ children, className = '', delay = 0 }) => {
  const { reduced } = useMotionSafe();
  if (reduced) return <div className={className}>{children}</div>;

  return (
    <m.div
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: DURATION.normal, delay, ease: EASE_EXPO_OUT }}
    >
      {children}
    </m.div>
  );
};

export default PageTransition;
