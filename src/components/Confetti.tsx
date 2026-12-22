import { CSSProperties } from 'react';

const COLORS = ['#C2F45B', '#0A3A2C', '#A9E33D', '#F7FBF5', '#E2B93B'];

// Fixed pseudo-random spread: rendering stays pure and every burst looks the same.
const PIECES = Array.from({ length: 48 }, (_, i) => ({
  '--left': `${(i * 37) % 100}%`,
  '--delay': `${((i * 13) % 20) / 20}s`,
  '--fall': `${2.2 + ((i * 7) % 10) / 8}s`,
  '--drift': `${((i * 29) % 120) - 60}px`,
  '--color': COLORS[i % COLORS.length]
})) as CSSProperties[];

/** One short celebration; hidden for people who ask for reduced motion. */
export default function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {PIECES.map((style, i) => (
        <span key={i} style={style} />
      ))}
    </div>
  );
}
