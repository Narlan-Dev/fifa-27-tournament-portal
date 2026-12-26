/** Builds the knockout from the format and fills it with results. Single final: no bracket reset. */
import { GROUP_LETTERS } from 'constants/tournament';
import { qualifierCount } from './format';
import { parseScore } from './score';
import { computeStandings, Standings } from './standings';

import { GroupLetter, MatchId, Tournament, TournamentConfig } from 'types/tournament';

export type Slot =
  | { kind: 'group'; group: GroupLetter; position: number }
  /** Position among all qualifiers by campaign; used when someone skips the first round. */
  | { kind: 'seed'; seed: number }
  | { kind: 'winner'; match: MatchId }
  | { kind: 'loser'; match: MatchId };

export type Side = 'upper' | 'lower' | 'final' | 'third';

export interface BracketMatch {
  id: MatchId;
  side: Side;
  slots: [Slot, Slot];
  /** Short code printed on the card and in "winner of" labels. */
  code: string;
  title: { id: string; number?: number };
}

export interface Round {
  title: { id: string; number?: number };
  matches: BracketMatch[];
}

export interface Bracket {
  format: TournamentConfig['format'];
  /** Rounds before the final, in playing order. */
  upper: Round[];
  lower: Round[];
  final: BracketMatch;
  third: BracketMatch | null;
  /** Every match, each one after those that feed it. */
  matches: BracketMatch[];
}

/** A match before byes are removed; null is a place nobody will fill. */
interface Draft {
  key: string;
  slots: [Source, Source];
}

type Source = { kind: 'slot'; slot: Slot } | { kind: 'winner' | 'loser'; key: string } | null;

const pairs = <T>(items: T[]): [T, T][] => Array.from({ length: items.length / 2 }, (_, i) => [items[2 * i], items[2 * i + 1]]);

/** Seeds in first-round order, keeping the best ones apart until late: 1-8, 4-5, 2-7, 3-6. */
function seedOrder(size: number): number[] {
  let order = [0];
  while (order.length < size) {
    const last = 2 * order.length - 1;
    order = order.flatMap((seed) => [seed, last - seed]);
  }
  return order;
}

function firstRound(config: TournamentConfig, size: number): [Source, Source][] {
  const { groupCount, advancing } = config;
  const qualifiers = qualifierCount(config);
  const slot = (seed: number): Source => {
    if (seed >= qualifiers) return null;
    if (qualifiers < size) return { kind: 'slot', slot: { kind: 'seed', seed } };
    return { kind: 'slot', slot: { kind: 'group', group: GROUP_LETTERS[seed % groupCount], position: Math.floor(seed / groupCount) } };
  };
  // The original 4 × 2 format pairs 1ºA×2ºD, 1ºB×2ºC, 1ºC×2ºB, 1ºD×2ºA in this order.
  const order =
    groupCount === 4 && advancing === 2 ? Array.from({ length: size / 2 }, (_, i) => [i, size - 1 - i]).flat() : seedOrder(size);
  return pairs(order.map(slot));
}

const winnerOf = (draft: Draft): Source => ({ kind: 'winner', key: draft.key });
const loserOf = (draft: Draft): Source => ({ kind: 'loser', key: draft.key });

function draftBracket(config: TournamentConfig) {
  const size = 2 ** Math.ceil(Math.log2(qualifierCount(config)));
  const round = (prefix: string, slots: [Source, Source][]) => slots.map((pair, i): Draft => ({ key: `${prefix}.${i}`, slots: pair }));

  const upper = [round('u1', firstRound(config, size))];
  while (upper[upper.length - 1].length > 1) {
    upper.push(round(`u${upper.length + 1}`, pairs(upper[upper.length - 1].map(winnerOf))));
  }

  if (config.format === 'single') {
    const final = upper.pop()![0];
    const third: Draft = { key: 'third', slots: pairs(upper[upper.length - 1].map(loserOf))[0] };
    return { upper, lower: [] as Draft[][], final, third };
  }

  // Losers of round 1 play each other; then each later round brings its losers in (crossed, to delay rematches).
  const lower = [round('l1', pairs(upper[0].map(loserOf)))];
  for (let r = 1; r < upper.length; r++) {
    const arriving = upper[r].map(loserOf).reverse();
    const survivors = lower[lower.length - 1].map(winnerOf);
    lower.push(
      round(
        `l${lower.length + 1}`,
        survivors.map((survivor, i): [Source, Source] => [survivor, arriving[i]])
      )
    );
    if (r < upper.length - 1) lower.push(round(`l${lower.length + 1}`, pairs(lower[lower.length - 1].map(winnerOf))));
  }
  const final: Draft = { key: 'final', slots: [winnerOf(upper[upper.length - 1][0]), winnerOf(lower[lower.length - 1][0])] };
  return { upper, lower, final, third: null };
}

const UPPER_NAMES: Record<number, { title: string; round: string; prefix: string; code: string }> = {
  8: { title: 'match.o', round: 'round.roundOf16', prefix: 'o', code: 'O' },
  4: { title: 'match.q', round: 'round.quarterFinals', prefix: 'q', code: 'Q' },
  2: { title: 'match.s', round: 'round.semiFinals', prefix: 's', code: 'SF' }
};

export function buildBracket(config: TournamentConfig): Bracket {
  const draft = draftBracket(config);
  const double = config.format === 'double';
  const matches: BracketMatch[] = [];
  /** What each drafted match turned into: its id, or what passes straight through a bye. */
  const outcomes = new Map<string, { winner: Source; loser: Source } | { id: MatchId }>();

  const resolve = (source: Source): Slot | null => {
    if (!source) return null;
    if (source.kind === 'slot') return source.slot;
    const outcome = outcomes.get(source.key)!;
    if ('id' in outcome) return { kind: source.kind, match: outcome.id };
    return resolve(outcome[source.kind]);
  };

  /** Registers the match, unless a bye makes it unnecessary. */
  const place = (item: Draft, side: Side, describe: () => Pick<BracketMatch, 'id' | 'code' | 'title'>) => {
    const [home, away] = item.slots.map(resolve);
    if (!home || !away) {
      const through = home ? item.slots[0] : away ? item.slots[1] : null;
      outcomes.set(item.key, { winner: through, loser: null });
      return null;
    }
    const match: BracketMatch = { ...describe(), side, slots: [home, away] };
    outcomes.set(item.key, { id: match.id });
    matches.push(match);
    return match;
  };

  const keep = (items: (BracketMatch | null)[]) => items.filter((match): match is BracketMatch => match !== null);
  const counters: Record<string, number> = {};
  const next = (prefix: string) => (counters[prefix] = (counters[prefix] ?? 0) + 1);

  const upper: Round[] = draft.upper.map((round) => {
    const names = UPPER_NAMES[round.length];
    if (!names) {
      // Only the double-elimination upper final gets here.
      const title = { id: 'round.upperFinal' };
      return { title, matches: keep([place(round[0], 'upper', () => ({ id: 'uf', code: 'UF', title }))]) };
    }
    const found = round.map((item) =>
      place(item, 'upper', () => {
        const number = next(names.prefix);
        return { id: `${names.prefix}${number}`, code: `${names.code}${number}`, title: { id: names.title, number } };
      })
    );
    return { title: { id: names.round }, matches: keep(found) };
  });

  // The lower bracket is fed by the upper one, so it is built after it.
  const lower: Round[] = draft.lower.map((round, index) => {
    const fromEnd = draft.lower.length - 1 - index;
    const title =
      fromEnd === 0
        ? { id: 'round.lowerFinal' }
        : fromEnd === 1
          ? { id: 'round.lowerSemiFinal' }
          : { id: 'round.lower', number: index + 1 };
    const found = round.map((item) =>
      place(item, 'lower', () => {
        if (fromEnd === 0) return { id: 'lf', code: 'LF', title };
        const number = next('l');
        return { id: `l${number}`, code: `L${number}`, title: fromEnd === 1 ? title : { id: 'match.l', number } };
      })
    );
    return { title, matches: keep(found) };
  });

  const third = draft.third && place(draft.third, 'third', () => ({ id: 'third', code: '3º', title: { id: 'match.third' } }));
  const final = place(draft.final, 'final', () => ({
    id: 'final',
    code: double ? 'GF' : 'F',
    title: { id: double ? 'match.final' : 'match.singleFinal' }
  }))!;

  return {
    format: config.format,
    upper: upper.filter((round) => round.matches.length),
    lower: lower.filter((round) => round.matches.length),
    final,
    third,
    matches
  };
}

export interface ResolvedMatch {
  home: string | null;
  away: string | null;
  winner: string | null;
  loser: string | null;
  isDraw: boolean;
}

export interface Placings {
  champion: string | null;
  runnerUp: string | null;
  third: string | null;
  fourth: string | null;
}

export function computeAllStandings({ groups, groupScores }: Tournament): Record<GroupLetter, Standings> {
  return Object.fromEntries(GROUP_LETTERS.map((letter) => [letter, computeStandings(groups[letter], groupScores[letter])])) as Record<
    GroupLetter,
    Standings
  >;
}

/** Qualifiers ordered by campaign: every group winner first, then every runner-up, and so on. */
function rankQualifiers(tournament: Tournament, standings: Record<GroupLetter, Standings>): string[] {
  const { groupCount, advancing } = tournament.config;
  const tables = GROUP_LETTERS.slice(0, groupCount).map((letter) => standings[letter]);
  if (!tables.every((table) => table.hasResults)) return [];

  return Array.from({ length: advancing }, (_, position) =>
    tables
      .flatMap((table) => {
        const name = table.ranking[position];
        return name ? [{ name, ...table.stats[name] }] : [];
      })
      .sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor)
      .map((entry) => entry.name)
  ).flat();
}

/** Propagates group positions, winners and losers through the whole bracket. A draw advances nobody. */
export function resolveBracket(tournament: Tournament, bracket: Bracket = buildBracket(tournament.config)) {
  const standings = computeAllStandings(tournament);
  const seeds = rankQualifiers(tournament, standings);
  const matches: Record<MatchId, ResolvedMatch> = {};

  const player = (slot: Slot): string | null => {
    if (slot.kind === 'seed') return seeds[slot.seed] ?? null;
    if (slot.kind !== 'group') return matches[slot.match][slot.kind];
    const table = standings[slot.group];
    return table.hasResults ? (table.ranking[slot.position] ?? null) : null;
  };

  for (const { id, slots } of bracket.matches) {
    const [home, away] = slots.map(player);
    const result: ResolvedMatch = { home, away, winner: null, loser: null, isDraw: false };
    const score = parseScore(tournament.knockoutScores[id]);
    if (score && home && away) {
      if (score[0] === score[1]) result.isDraw = true;
      else [result.winner, result.loser] = score[0] > score[1] ? [home, away] : [away, home];
    }
    matches[id] = result;
  }

  // Third place: winner of its match, or, in double elimination, who fell in the lower final.
  const lowerSemi = bracket.lower[bracket.lower.length - 2]?.matches[0];
  const placings: Placings = {
    champion: matches.final.winner,
    runnerUp: matches.final.loser,
    third: bracket.third ? matches[bracket.third.id].winner : (matches.lf?.loser ?? null),
    fourth: bracket.third ? matches[bracket.third.id].loser : lowerSemi ? matches[lowerSemi.id].loser : null
  };

  return { bracket, matches, placings };
}
