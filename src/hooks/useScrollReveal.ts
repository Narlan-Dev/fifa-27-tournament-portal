import { useLayoutEffect } from 'react';

import { allowsMotion } from 'utils/motion';

/**
 * Marks matching blocks as "pending" until they scroll into view; styles/animations.css does the rest.
 * Without JavaScript or motion nothing is ever hidden.
 */
export default function useScrollReveal(selector: string) {
  useLayoutEffect(() => {
    if (!allowsMotion()) return;

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          (entry.target as HTMLElement).dataset.reveal = 'shown';
          observer.unobserve(entry.target);
        }),
      { rootMargin: '0px 0px -8% 0px' }
    );

    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      element.dataset.reveal = 'pending';
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, [selector]);
}
