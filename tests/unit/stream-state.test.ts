import { describe, expect, it } from 'vitest';

import { normalizeTournament } from 'domain/tournament';
import { applyStreamEvent } from 'framework/rest/client/stream-state';

describe('stream state', () => {
  const initial = applyStreamEvent(null, 'put', '/', { playerNames: ['a', 'b'], groupScores: { A: ['1-0', '2-0'] } });

  it('keeps sibling scores when one list item changes', () => {
    const next = applyStreamEvent(initial, 'patch', '/', { 'groupScores/A/1': '3-3', updatedAt: 5 });
    expect(normalizeTournament(next)).toMatchObject({ playerNames: ['a', 'b'], updatedAt: 5 });
    expect(normalizeTournament(next).groupScores.A).toEqual(['1-0', '3-3']);
  });

  it('removes nodes written as null', () => {
    const next = applyStreamEvent(initial, 'put', '/groupScores', null);
    expect(normalizeTournament(next).groupScores.A).toEqual([]);
  });
});
