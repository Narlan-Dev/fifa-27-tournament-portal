import { describe, expect, it } from 'vitest';

import { normalizeTournament } from 'domain/tournament';
import { fromLegacyDatabase } from '../../scripts/firebase/legacy.mjs';

describe('legacy import', () => {
  it('maps the old Portuguese keys and keeps every score', () => {
    const tournament = fromLegacyDatabase({
      state: {
        nomesJogadores: ['Ana', 'Bia'],
        gruposTimes: { A: ['Bia', 'Ana'], B: [] },
        placaresGrupos: { A: ['2-1'], B: [] },
        placaresMata: { q1: '1-0', q2: '' }
      }
    });
    expect(tournament).toEqual({
      playerNames: ['Ana', 'Bia'],
      groups: { A: ['Bia', 'Ana'] },
      groupScores: { A: ['2-1'] },
      knockoutScores: { q1: '1-0' }
    });
    expect(normalizeTournament(tournament).groups.B).toEqual([]);
  });

  it('refuses a file without players', () => expect(() => fromLegacyDatabase({ state: {} })).toThrow());
});
