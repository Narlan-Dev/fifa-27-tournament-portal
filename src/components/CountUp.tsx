import { useEffect, useRef, useState } from 'react';

import { allowsMotion } from 'utils/motion';

const DURATION_MS = 1100;

/** Counts from zero the first time it is seen; afterwards it simply shows the current value. */
export default function CountUp({ value, format = String }: { value: number; format?: (value: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const element = ref.current;
    if (!element || !allowsMotion()) return;

    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const elapsed = Math.min(1, Math.max(0, (now - start) / DURATION_MS));
        setProgress(1 - (1 - elapsed) ** 3);
        if (elapsed < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span ref={ref}>
      {/* Screen readers get the final value, not every frame. */}
      <span aria-hidden="true">{format(Math.round(value * progress))}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
