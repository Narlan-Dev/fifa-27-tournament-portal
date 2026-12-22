import { MatchId } from 'types/tournament';

/** Short code printed on each match card and in "winner of" / "loser of" labels. */
export const MATCH_CODES: Record<MatchId, string> = {
  q1: 'Q1',
  q2: 'Q2',
  q3: 'Q3',
  q4: 'Q4',
  s1: 'SF1',
  s2: 'SF2',
  uf: 'UF',
  l1: 'L1',
  l2: 'L2',
  l3: 'L3',
  l4: 'L4',
  l5: 'L5',
  lf: 'LF',
  final: 'GF'
};
