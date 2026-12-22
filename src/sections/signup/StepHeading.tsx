import { ReactNode, useEffect, useRef } from 'react';

/** Receives focus when its step appears, so keyboard and screen reader users follow along. */
export default function StepHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => ref.current?.focus(), []);

  return (
    <h2 ref={ref} tabIndex={-1} className="signup-heading">
      {children}
    </h2>
  );
}
