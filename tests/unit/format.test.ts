import { describe, expect, it } from 'vitest';

import { buildBracket, resolveBracket } from 'domain/bracket';
import { drawGroups } from 'domain/draw';
import { configProblem, DEFAULT_CONFIG, normalizeConfig, qualifierCount, suggestConfig } from 'domain/format';
import { formatPatch } from 'domain/format-change';
import { groupFixtures } from 'domain/schedule';
import { applyPatch, normalizeTournament } from 'domain/tournament';

import { TournamentConfig } from 'types/tournament';

const names = (count: number) => Array.from({ length: count }, (_, i) => `P${i + 1}`);

/** Every knockout size the organizer can choose, in both formats. */
const EVERY_FORMAT: TournamentConfig[] = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((groupCount) =>
  [1, 2, 3, 4, 5, 6, 7, 8]
    .flatMap((advancing) => (['double', 'single'] as const).map((format) => ({ ...DEFAULT_CONFIG, groupCount, advancing, format })))
    .filter((config) => qualifierCount(config) >= 4 && qualifierCount(config) <= 16)
);

/** Plays group stage and knockout to the end, the first listed player winning every match. */
function playAll(config: TournamentConfig) {
  const playerCount = config.groupCount * Math.max(2, config.advancing);
  const groups = drawGroups(names(playerCount), config.groupCount, () => 0.5);
  const groupScores = Object.fromEntries(
    Object.entries(groups).map(([letter, players]) => [letter, groupFixtures(players).map(() => '2-0')])
  );
  const knockoutScores = Object.fromEntries(buildBracket(config).matches.map((match) => [match.id, '1-0']));
  return resolveBracket(normalizeTournament({ config, playerNames: names(playerCount), groups, groupScores, knockoutScores }));
}

describe('bracket of any format', () => {
  it.each(EVERY_FORMAT)('$groupCount groups, $advancing advancing, $format elimination plays to a full podium', (config) => {
    const { bracket, matches, placings } = playAll(config);
    const qualifiers = qualifierCount(config);

    // Single final: a double elimination takes 2n - 2 games; a single one n - 1 plus third place.
    expect(bracket.matches).toHaveLength(config.format === 'double' ? 2 * qualifiers - 2 : qualifiers);
    expect(bracket.matches.every((match) => matches[match.id].winner && matches[match.id].loser)).toBe(true);
    expect(new Set(Object.values(placings)).size).toBe(4);
    expect(Object.values(placings)).not.toContain(null);

    // Everybody who qualified enters, and nobody enters twice.
    const entries = bracket.matches.flatMap((match) => match.slots).filter((slot) => slot.kind === 'group' || slot.kind === 'seed');
    expect(new Set(entries.map((slot) => JSON.stringify(slot))).size).toBe(qualifiers);
    expect(entries).toHaveLength(qualifiers);
  });

  it('keeps the ids and pairings of the original format', () => {
    const bracket = buildBracket(DEFAULT_CONFIG);
    expect(bracket.matches.map((match) => match.id).sort()).toEqual(
      ['q1', 'q2', 'q3', 'q4', 's1', 's2', 'uf', 'l1', 'l2', 'l3', 'l4', 'l5', 'lf', 'final'].sort()
    );
    const slotsOf = (id: string) =>
      bracket.matches
        .find((match) => match.id === id)!
        .slots.map((slot) => (slot.kind === 'group' ? `${slot.group}${slot.position + 1}` : slot.kind !== 'seed' ? slot.match : ''));
    expect(['q1', 'q2', 'q3', 'q4'].map(slotsOf)).toEqual([
      ['A1', 'D2'],
      ['B1', 'C2'],
      ['C1', 'B2'],
      ['D1', 'A2']
    ]);
    expect(slotsOf('l3')).toEqual(['l1', 's2']);
    expect(slotsOf('lf')).toEqual(['l5', 'uf']);
  });

  it('crosses two groups and gives the best campaigns the byes', () => {
    const eight = buildBracket({ ...DEFAULT_CONFIG, groupCount: 2 });
    expect(eight.matches.slice(0, 2).map((match) => match.slots)).toMatchObject([
      [
        { group: 'A', position: 0 },
        { group: 'B', position: 1 }
      ],
      [
        { group: 'B', position: 0 },
        { group: 'A', position: 1 }
      ]
    ]);

    // Six qualifiers in a bracket of eight: seeds 1 and 2 wait in the semifinals.
    const six = buildBracket({ ...DEFAULT_CONFIG, groupCount: 3, format: 'single' });
    expect(six.upper[0].matches).toHaveLength(2);
    expect(six.upper[1].matches.map((match) => match.slots[0])).toEqual([
      { kind: 'seed', seed: 0 },
      { kind: 'seed', seed: 1 }
    ]);
  });
});

describe('format rules', () => {
  it('explains what cannot be played', () => {
    const problem = (config: Partial<TournamentConfig>, players = 8) =>
      configProblem({ ...DEFAULT_CONFIG, ...config }, players)?.id ?? null;
    expect(problem({ groupCount: 2 })).toBeNull();
    expect(problem({ groupCount: 1 })).toBe('format.error.fewQualifiers');
    expect(problem({ groupCount: 8, advancing: 3 }, 40)).toBe('format.error.manyQualifiers');
    expect(problem({ groupCount: 5 })).toBe('format.error.smallGroups');
    expect(problem({ advancing: 3 })).toBe('format.error.advancing');
    expect(problem({ groupCount: 1, advancing: 8 }, 30)).toBe('format.error.bigGroups');
    expect(problem({ prizeShares: [50, 30] })).toBe('format.error.shareSum');
    expect(problem({ prizeShares: [100, 0] })).toBe('format.error.shareValue');
  });

  it('suggests something playable for any reasonable turnout', () => {
    for (let players = 4; players <= 64; players++) expect(configProblem(suggestConfig(players, [100]), players)).toBeNull();
    expect(suggestConfig(8, [100])).toMatchObject({ groupCount: 2, advancing: 2, format: 'double' });
  });

  it('falls back to the original format when nothing valid is stored', () => {
    expect(normalizeConfig(undefined)).toEqual(DEFAULT_CONFIG);
    expect(normalizeConfig({ groupCount: 99, format: 'x', prizeShares: { 0: 70, 1: 30 } })).toEqual({
      ...DEFAULT_CONFIG,
      prizeShares: [70, 30]
    });
  });

  it('erases only what a new format invalidates', () => {
    const current = normalizeTournament({
      playerNames: names(8),
      groups: drawGroups(names(8), 4),
      groupScores: { A: ['1-0'] },
      knockoutScores: { q1: '1-0' }
    });
    const changed = (config: Partial<TournamentConfig>) => formatPatch(current, { ...DEFAULT_CONFIG, ...config });

    expect(Object.keys(changed({ prizeShares: [100] }))).toEqual(['config']);
    expect(changed({ format: 'single' })).toMatchObject({ knockoutScores: null });
    expect(changed({ format: 'single' })).not.toHaveProperty('groups');

    const redrawn = applyPatch(current, changed({ groupCount: 2 }));
    expect(Object.values(redrawn.groups).map((group) => group.length)).toEqual([4, 4, 0, 0, 0, 0, 0, 0]);
    expect(redrawn.groupScores.A).toEqual([]);
  });
});
