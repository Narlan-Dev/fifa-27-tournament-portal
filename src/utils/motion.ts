/** Animations only run on screen and when the person has not asked for reduced motion. */
export const allowsMotion = () => window.matchMedia('screen and (prefers-reduced-motion: no-preference)').matches;
