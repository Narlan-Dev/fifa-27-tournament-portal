import { GROUP_LETTERS } from 'constants/tournament';

export type GroupLetter = (typeof GROUP_LETTERS)[number];
/** o1…, q1…, s1, s2, uf, l1…, lf, third, final: which ones exist depends on the format. */
export type MatchId = string;

export interface TournamentConfig {
  groupCount: number;
  /** Players per group that go on to the knockout. */
  advancing: number;
  format: 'double' | 'single';
  /** Percent of the total per place, champion first. */
  prizeShares: number[];
}

export interface Tournament {
  config: TournamentConfig;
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
