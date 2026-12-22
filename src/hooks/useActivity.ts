import { useEffect, useState } from 'react';

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const;

export default function useActivity(idleMs: number) {
  const [active, setActive] = useState(() => document.visibilityState === 'visible');

  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout> | undefined;
    let lastSeen = 0;

    const arm = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setActive(false), idleMs);
    };

    const wake = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastSeen < 1000) return;
      lastSeen = now;
      setActive(true);
      arm();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        lastSeen = 0;
        wake();
      } else {
        clearTimeout(idleTimer);
        setActive(false);
      }
    };

    wake();
    EVENTS.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearTimeout(idleTimer);
      EVENTS.forEach((name) => window.removeEventListener(name, wake));
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [idleMs]);

  return active;
}
