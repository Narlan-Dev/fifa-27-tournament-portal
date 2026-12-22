import { ENTRY_FEE_CENTS, PRIZE_SHARES } from 'constants/prizes';

export interface Prizes {
  champion: number;
  runnerUp: number;
  third: number;
  fourth: number;
  total: number;
}

/** All values in cents. Fourth place takes what is left so the parts always add up to the total. */
export function computePrizes(playerCount: number): Prizes {
  const total = playerCount * ENTRY_FEE_CENTS;
  const champion = Math.round((total * PRIZE_SHARES.champion) / 100);
  const runnerUp = Math.round((total * PRIZE_SHARES.runnerUp) / 100);
  const third = Math.round((total * PRIZE_SHARES.third) / 100);
  return { champion, runnerUp, third, fourth: total - champion - runnerUp - third, total };
}
