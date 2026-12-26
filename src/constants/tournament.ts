export const GROUP_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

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

// Limits of the format the organizer chooses (database.rules.json enforces the same ones).
export const MAX_GROUPS = GROUP_LETTERS.length;
export const MAX_ADVANCING = 8;
export const MIN_QUALIFIERS = 4;
export const MAX_QUALIFIERS = 16;
/** A group stores at most 20 scores, one per player. */
export const MAX_GROUP_SIZE = 20;
/** Only four places are decided by the bracket. */
export const MAX_PRIZE_PLACES = 4;
