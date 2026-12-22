import { GROUP_LETTERS, KNOCKOUT_MATCH_IDS } from 'constants/tournament';
import { parseScore } from './score';
import { computeStandings, Standings } from './standings';

import { GroupLetter, MatchId, Tournament } from 'types/tournament';

export type Slot =
  { kind: 'group'; group: GroupLetter; position: number } | { kind: 'winner'; match: MatchId } | { kind: 'loser'; match: MatchId };

export interface ResolvedMatch {
  home: string | null;
  away: string | null;
  winner: string | null;
  loser: string | null;
  isDraw: boolean;
}

const group = (letter: GroupLetter, position: number): Slot => ({ kind: 'group', group: letter, position });
const winner = (match: MatchId): Slot => ({ kind: 'winner', match });
const loser = (match: MatchId): Slot => ({ kind: 'loser', match });

/** Double-elimination bracket: which slot feeds each side of each match. */
export const BRACKET: Record<MatchId, [Slot, Slot]> = {
  q1: [group('A', 0), group('D', 1)],
  q2: [group('B', 0), group('C', 1)],
  q3: [group('C', 0), group('B', 1)],
  q4: [group('D', 0), group('A', 1)],
  s1: [winner('q1'), winner('q2')],
  s2: [winner('q3'), winner('q4')],
  uf: [winner('s1'), winner('s2')],
  l1: [loser('q1'), loser('q2')],
  l2: [loser('q3'), loser('q4')],
  l3: [winner('l1'), loser('s2')],
  l4: [winner('l2'), loser('s1')],
  l5: [winner('l3'), winner('l4')],
  lf: [winner('l5'), loser('uf')],
  final: [winner('uf'), winner('lf')]
};

export function computeAllStandings({ groups, groupScores }: Tournament): Record<GroupLetter, Standings> {
  return Object.fromEntries(GROUP_LETTERS.map((letter) => [letter, computeStandings(groups[letter], groupScores[letter])])) as Record<
    GroupLetter,
    Standings
  >;
}

/** Propagates group positions, winners and losers through the whole bracket. A draw advances nobody. */
export function resolveBracket(tournament: Tournament): Record<MatchId, ResolvedMatch> {
  const standings = computeAllStandings(tournament);
  const resolved = {} as Record<MatchId, ResolvedMatch>;

  const resolveSlot = (slot: Slot): string | null => {
    if (slot.kind !== 'group') return resolveMatch(slot.match)[slot.kind];
    const table = standings[slot.group];
    return table.hasResults ? (table.ranking[slot.position] ?? null) : null;
  };

  const resolveMatch = (id: MatchId): ResolvedMatch => {
    if (resolved[id]) return resolved[id];
    const [home, away] = BRACKET[id].map(resolveSlot);
    const result: ResolvedMatch = { home, away, winner: null, loser: null, isDraw: false };
    const score = parseScore(tournament.knockoutScores[id]);
    if (score && home && away) {
      if (score[0] === score[1]) result.isDraw = true;
      else [result.winner, result.loser] = score[0] > score[1] ? [home, away] : [away, home];
    }
    return (resolved[id] = result);
  };

  KNOCKOUT_MATCH_IDS.forEach(resolveMatch);
  return resolved;
}
