import { useRef } from 'react';
import { m, useInView } from 'framer-motion';
import { DURATION, EASE_EXPO_OUT, useMotionSafe } from './motionTokens';

export default function RevealText({
  children,
  as: Tag = 'span',
  delay = 0,
  className = '',
}) {
  const { reduced } = useMotionSafe();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 'some' });

  if (reduced) {
    return <Tag className={className}>{children}</Tag>;
  }

  return (
    <Tag ref={ref} className={`inline-block overflow-hidden align-bottom ${className}`}>
      <m.span
        className="inline-block"
        initial={{ y: '105%', opacity: 0 }}
        animate={isInView ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
        transition={{
          duration: DURATION.editorial,
          delay,
          ease: EASE_EXPO_OUT,
        }}
      >
        {children}
      </m.span>
    </Tag>
  );
}
