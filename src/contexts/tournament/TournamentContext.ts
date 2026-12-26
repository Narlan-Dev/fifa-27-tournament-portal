import { createContext } from 'react';

import type { Bracket, Placings, ResolvedMatch } from 'domain/bracket';
import type { Prizes } from 'domain/prizes';
import type { StreamStatus } from 'framework/rest/client/stream';
import type { MatchId, SaveStatus, Tournament, TournamentPatch, TournamentSnapshot, GroupLetter } from 'types/tournament';

export interface TournamentContextValue {
  tournament: TournamentSnapshot;
  bracket: Bracket;
  matches: Record<MatchId, ResolvedMatch>;
  placings: Placings;
  prizes: Prizes;
  canEdit: boolean;
  isError: boolean;
  liveStatus: StreamStatus;
  saveStatus: SaveStatus;
  retry: () => void;
  setGroupScore: (group: GroupLetter, fixture: number, score: string) => void;
  setKnockoutScore: (match: MatchId, score: string) => void;
  /** Immediate write built from the latest data. `discardEdits` drops unsent scores first (draw, reset). */
  commit: (build: (current: Tournament) => TournamentPatch | null, options?: { discardEdits?: boolean }) => Promise<boolean>;
}

export const TournamentContext = createContext<TournamentContextValue | null>(null);
