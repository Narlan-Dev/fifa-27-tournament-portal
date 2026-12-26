import { describe, expect, it } from 'vitest';

import { resolveBracket } from 'domain/bracket';
import { drawGroups } from 'domain/draw';
import { DEFAULT_CONFIG } from 'domain/format';
import { computePrizes } from 'domain/prizes';
import { groupFixtures } from 'domain/schedule';
import { parseScore, sanitizeScoreInput } from 'domain/score';
import { computeStandings } from 'domain/standings';
import { applyPatch, hasAnyScore, isDrawOutdated, isNameTaken, nextPlayerName, normalizeTournament } from 'domain/tournament';

const names = (count: number) => Array.from({ length: count }, (_, i) => `P${i + 1}`);

describe('score', () => {
  it.each(['3-1', '3x1', '3X1', '3×1', '3–1', ' 3 - 1 '])('parses %j', (text) => expect(parseScore(text)).toEqual([3, 1]));
  it.each(['', '3', '3-', 'a-b', '3-1 (5-4)', null])('rejects %j', (text) => expect(parseScore(text)).toBeNull());
  it('drops characters the database refuses', () => expect(sanitizeScoreInput('3a-1!')).toBe('3-1'));
});

describe('draw and schedule', () => {
  it('splits players into four balanced groups without losing anyone', () => {
    const groups = drawGroups(names(13), 4);
    expect(Object.values(groups).map((g) => g.length)).toEqual([4, 3, 3, 3, 0, 0, 0, 0]);
    expect(Object.values(groups).flat().sort()).toEqual(names(13).sort());
  });

  it.each([3, 4, 5, 6, 16])('gives each of %i players exactly two games', (size) => {
    const games = groupFixtures(names(size)).flat();
    for (const player of names(size)) expect(games.filter((p) => p === player)).toHaveLength(2);
  });

  it('keeps the fixture order that saved scores depend on', () => {
    expect(groupFixtures(['a', 'b', 'c', 'd'])).toEqual([
      ['a', 'b'],
      ['c', 'd'],
      ['a', 'c'],
      ['b', 'd']
    ]);
  });
});

describe('standings', () => {
  it('ranks by points, goal difference and goals scored', () => {
    const table = computeStandings(['a', 'b', 'c'], ['1-0', '0-3', '2-2']);
    expect(table.ranking).toEqual(['c', 'a', 'b']);
    expect(table.stats.c).toMatchObject({ points: 4, goalDifference: 3, played: 2 });
    expect(table.hasResults).toBe(true);
  });
});

describe('bracket', () => {
  const tournament = normalizeTournament({
    groups: { A: ['a1', 'a2'], B: ['b1', 'b2'], C: ['c1', 'c2'], D: ['d1', 'd2'] },
    groupScores: { A: ['1-0'], B: ['1-0'], C: ['1-0'], D: ['1-0'] },
    knockoutScores: { q1: '2-0', q2: '2-0', q3: '2-0', q4: '2-0', s1: '2-0', s2: '1-1' }
  });

  it('propagates winners and losers', () => {
    const { matches } = resolveBracket(tournament);
    expect(matches.q1).toMatchObject({ home: 'a1', away: 'd2', winner: 'a1', loser: 'd2' });
    expect(matches.l1).toMatchObject({ home: 'd2', away: 'c2' });
    expect(matches.l4.away).toBe('b1');
  });

  it('advances nobody on a draw', () => {
    const { matches } = resolveBracket(tournament);
    expect(matches.s2).toMatchObject({ isDraw: true, winner: null });
    expect(matches.uf.away).toBeNull();
  });
});

describe('prizes', () => {
  it('always adds up to the total collected, whatever the split', () => {
    for (let players = 2; players <= 64; players++) {
      for (const shares of [DEFAULT_CONFIG.prizeShares, [100], [60, 40], [34, 33, 33]]) {
        const { places, total } = computePrizes(players, shares);
        expect(places).toHaveLength(shares.length);
        expect(places.reduce((sum, value) => sum + value, 0)).toBe(total);
      }
    }
    expect(computePrizes(13, DEFAULT_CONFIG.prizeShares)).toEqual({ places: [13650, 11375, 10465, 10010], total: 45500 });
  });
});

describe('tournament', () => {
  it('rebuilds lists the database returns as objects or omits', () => {
    const snapshot = normalizeTournament({ playerNames: { 0: 'a', 1: 'b' }, groupScores: { A: { 2: '1-0' } } });
    expect(snapshot.playerNames).toEqual(['a', 'b']);
    expect(snapshot.groupScores.A).toEqual(['', '', '1-0']);
    expect(snapshot.groups.B).toEqual([]);
    expect(snapshot.knockoutScores).toEqual({});
  });

  it('applies pending edits without touching the original', () => {
    const before = normalizeTournament({ groupScores: { A: ['1-0'] }, knockoutScores: { q1: '2-1' } });
    const after = applyPatch(before, { 'groupScores/A/1': '3-3', 'knockoutScores/q1': null });
    expect(after.groupScores.A).toEqual(['1-0', '3-3']);
    expect(after.knockoutScores.q1).toBeUndefined();
    expect(before.knockoutScores.q1).toBe('2-1');
    expect(hasAnyScore(applyPatch(after, { groupScores: null }))).toBe(false);
  });

  it('flags an outdated draw and duplicate names', () => {
    const snapshot = normalizeTournament({ playerNames: ['a', 'b', 'c'], groups: { A: ['a', 'b'] } });
    expect(isDrawOutdated(snapshot)).toBe(true);
    expect(isNameTaken(['João'], 'joão')).toBe(true);
    expect(isNameTaken(['João'], 'joão', 0)).toBe(false);
    expect(nextPlayerName(['Novo Jogador'], 'Novo Jogador')).toBe('Novo Jogador 2');
  });
});
