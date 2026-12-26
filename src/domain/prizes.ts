import { ENTRY_FEE_CENTS } from 'constants/prizes';

export interface Prizes {
  /** Champion first; only the paid places. */
  places: number[];
  total: number;
}

/** All values in cents. The last paid place takes what is left so the parts always add up to the total. */
export function computePrizes(playerCount: number, shares: readonly number[]): Prizes {
  const total = playerCount * ENTRY_FEE_CENTS;
  const places = shares.map((share) => Math.round((total * share) / 100));
  places[places.length - 1] = total - places.slice(0, -1).reduce((sum, value) => sum + value, 0);
  return { places, total };
}
