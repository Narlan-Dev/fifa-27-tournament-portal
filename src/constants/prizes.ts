/** Entry fee per player, in cents. */
export const ENTRY_FEE_CENTS = 3500;

/** Share of the total collected, in percent. The last place receives the rounding remainder. */
export const PRIZE_SHARES = { champion: 30, runnerUp: 25, third: 23, fourth: 22 } as const;
