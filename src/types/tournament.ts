import { GROUP_LETTERS, KNOCKOUT_MATCH_IDS } from 'constants/tournament';

export type GroupLetter = (typeof GROUP_LETTERS)[number];
export type MatchId = (typeof KNOCKOUT_MATCH_IDS)[number];

export interface Tournament {
  playerNames: string[];
  groups: Record<GroupLetter, string[]>;
  groupScores: Record<GroupLetter, string[]>;
  knockoutScores: Record<MatchId, string>;
}

export interface TournamentSnapshot extends Tournament {
  /** Server timestamp of the last write; null while nothing has been saved. */
  updatedAt: number | null;
}

/** Multi-location update, with paths relative to the tournament node. */
export type TournamentPatch = Record<string, unknown>;

export type SaveStatus = 'saved' | 'saving' | 'error';
