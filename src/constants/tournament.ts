export const GROUP_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const KNOCKOUT_MATCH_IDS = ['q1', 'q2', 'q3', 'q4', 's1', 's2', 'uf', 'l1', 'l2', 'l3', 'l4', 'l5', 'lf', 'final'] as const;

export const DEFAULT_PLAYER_NAMES = [
  'Thales',
  'Gabriel',
  'Narlan',
  'Samuel',
  'Luanderson',
  'Diego',
  'Jean',
  'Duda',
  'Kauan',
  'João',
  'Emanuel',
  'Ismael',
  'Jhon Lucas'
];

// The database rules (database.rules.json) enforce these same limits.
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 64;
export const MAX_NAME_LENGTH = 40;
export const MAX_SCORE_LENGTH = 12;

/** Players per group that advance to the knockout stage. */
export const ADVANCING_PER_GROUP = 2;
